import { createHmac, timingSafeEqual } from "node:crypto";
import {
  LoginRequestSchema,
  SessionResponseSchema,
  TotpChallengeResponseSchema,
  TotpRecoveryRequestSchema,
  TotpSetupRequestSchema,
  TotpVerifyRequestSchema,
} from "@incepto/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpException,
  Inject,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import { SkipThrottle, Throttle } from "@nestjs/throttler";
import { APIError } from "better-auth";
import { AuditService } from "./audit/audit.service.js";
import type { AuthenticatedRequest } from "./auth.types.js";
import type { BetterAuthInstance } from "./better-auth.js";
import { AdminTwoFactorSetup } from "./decorators/admin-two-factor-setup.decorator.js";
import { Public } from "./decorators/public.decorator.js";
import { Roles } from "./decorators/roles.decorator.js";
import { BETTER_AUTH } from "./guards/auth.guard.js";
import { LoginLockoutService } from "./login-lockout.service.js";
import { forwardedIp, SKIP_ALL_AUTH_THROTTLE } from "./rate-limit.js";

function nodeHeaders(request: AuthenticatedRequest): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(request.headers ?? {})) {
    if (typeof value === "string") {
      headers.set(key, value);
    } else if (Array.isArray(value)) {
      headers.set(key, value.join(", "));
    }
  }
  return headers;
}

function forwardSetCookies(
  source: Headers,
  response: { setHeader: (name: string, value: string | string[]) => void },
): void {
  const setCookie = source.getSetCookie?.();
  if (setCookie) {
    response.setHeader("Set-Cookie", setCookie);
  }
}

function readCookieValue(
  cookieHeader: string | undefined,
  cookieName: string,
): string | null {
  if (!cookieHeader) {
    return null;
  }
  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) {
      continue;
    }
    const name = part.slice(0, separator).trim();
    if (name !== cookieName) {
      continue;
    }
    const rawValue = part.slice(separator + 1).trim();
    const unquoted =
      rawValue.startsWith('"') && rawValue.endsWith('"')
        ? rawValue.slice(1, -1)
        : rawValue;
    try {
      return decodeURIComponent(unquoted);
    } catch {
      return unquoted;
    }
  }
  return null;
}

function rethrowAuthError(error: unknown): never {
  if (error instanceof APIError) {
    const bodyMessage =
      typeof error.body?.message === "string" ? error.body.message : undefined;
    throw new HttpException(
      bodyMessage || error.message || "Authentication failed",
      error.statusCode || 400,
    );
  }
  throw error;
}

function verifySignedCookieValue(
  signedValue: string,
  secret: string,
): string | null {
  const dotIndex = signedValue.lastIndexOf(".");
  if (dotIndex <= 0) {
    return null;
  }
  const value = signedValue.slice(0, dotIndex);
  const signature = signedValue.slice(dotIndex + 1);
  if (!signature) {
    return null;
  }
  const expected = createHmac("sha256", secret).update(value).digest();
  let actual: Buffer;
  try {
    actual = Buffer.from(signature, "base64");
  } catch {
    return null;
  }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
    return null;
  }
  return value;
}

function trustProxyHops(): number {
  const parsed = Number(process.env.AUTH_TRUST_PROXY_HOPS);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 1;
}

function clientIp(request: AuthenticatedRequest): string | undefined {
  const ip = forwardedIp(
    {
      headers: request.headers as Record<string, string | string[] | undefined>,
    },
    trustProxyHops(),
  );
  return ip === "unknown" ? undefined : ip;
}

@Controller("auth")
export class AuthController {
  constructor(
    @Inject(BETTER_AUTH) private readonly auth: BetterAuthInstance,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(LoginLockoutService)
    private readonly loginLockout: LoginLockoutService,
  ) {}

  @Public()
  @SkipThrottle({
    totpIp: true,
    totpAccount: true,
    leadIp: true,
    leadEmail: true,
  })
  @Throttle({ loginIp: {}, loginAccount: {} })
  @Post("login")
  async login(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: {
      setHeader: (name: string, value: string | string[]) => void;
    },
    @Body() body: unknown,
  ) {
    const parsed = LoginRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException("Invalid login request");
    }

    const remoteIp = clientIp(request);
    const userAgent =
      typeof request.headers["user-agent"] === "string"
        ? request.headers["user-agent"]
        : undefined;

    const lockStatus = await this.loginLockout.getStatus(parsed.data.email);
    if (lockStatus.locked) {
      await this.audit.record({
        action: "auth.login.locked",
        targetType: "auth-entrypoint",
        metadata: {
          method: "password",
          remainingSeconds: lockStatus.remainingSeconds,
        },
        ipAddress: remoteIp,
        userAgent,
      });
      const minutes = Math.max(1, Math.ceil(lockStatus.remainingSeconds / 60));
      throw new HttpException(
        `Account temporarily locked after repeated failed attempts. Try again in ${minutes} minute(s).`,
        429,
      );
    }

    try {
      const signInBody: {
        email: string;
        password: string;
        turnstileToken?: string;
      } = {
        email: parsed.data.email,
        password: parsed.data.password,
      };
      if (parsed.data.turnstileToken !== undefined) {
        signInBody.turnstileToken = parsed.data.turnstileToken;
      }
      const result = await this.auth.api.signInEmail({
        body: signInBody,
        headers: nodeHeaders(request),
        returnHeaders: true,
      });
      await this.loginLockout.clear(parsed.data.email);
      const resultHeaders =
        "headers" in result && result.headers instanceof Headers
          ? result.headers
          : new Headers();
      forwardSetCookies(resultHeaders, response);
      return "response" in result ? result.response : result;
    } catch (error) {
      const isBotCheckFailure =
        error instanceof APIError &&
        error.statusCode === 403 &&
        (typeof error.body?.message === "string"
          ? error.body.message
          : error.message) === "Bot verification failed";

      if (isBotCheckFailure) {
        rethrowAuthError(error);
      }

      await this.audit.record({
        action: "auth.login.failure",
        targetType: "auth-entrypoint",
        metadata: { method: "password" },
        ipAddress: remoteIp,
        userAgent,
      });
      const failState = await this.loginLockout.recordFailure(
        parsed.data.email,
      );
      if (failState.locked) {
        const minutes = Math.max(1, Math.ceil(failState.remainingSeconds / 60));
        throw new HttpException(
          `Too many failed sign-in attempts. This account is locked for ${minutes} minutes.`,
          429,
        );
      }
      rethrowAuthError(error);
    }
  }

  @SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
  @Get("session")
  async session(@Req() request: AuthenticatedRequest) {
    return SessionResponseSchema.parse({
      authenticated: true,
      principal: request.authPrincipal ?? null,
    });
  }

  @SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
  @Post("logout")
  async logout(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: {
      setHeader: (name: string, value: string | string[]) => void;
    },
  ) {
    const principal = request.authPrincipal;
    const result = await this.auth.api.signOut({
      headers: nodeHeaders(request),
      returnHeaders: true,
    });
    if ("headers" in result && result.headers instanceof Headers) {
      forwardSetCookies(result.headers, response);
    }

    await this.audit.record({
      actorId: principal?.id,
      actorRole: principal?.role,
      action: "auth.logout",
      targetType: "user",
      targetId: principal?.id,
      metadata: { success: true },
      ipAddress: clientIp(request),
      userAgent:
        typeof request.headers["user-agent"] === "string"
          ? request.headers["user-agent"]
          : undefined,
    });
    return { success: true as const };
  }

  @Roles("admin")
  @AdminTwoFactorSetup()
  @SkipThrottle({
    loginIp: true,
    loginAccount: true,
    leadIp: true,
    leadEmail: true,
  })
  @Throttle({ totpIp: {}, totpAccount: {} })
  @Post("totp/setup")
  async setupTotp(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: {
      setHeader: (name: string, value: string | string[]) => void;
    },
    @Body() body: unknown,
  ) {
    const parsed = TotpSetupRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException("Invalid TOTP setup request");
    }

    try {
      const result = await this.auth.api.enableTwoFactor({
        body: {
          password: parsed.data.password,
          method: "totp",
          issuer: "Incepto Scholars",
        },
        headers: nodeHeaders(request),
        returnHeaders: true,
      });
      if ("headers" in result && result.headers instanceof Headers) {
        forwardSetCookies(result.headers, response);
      }
      const payload = "response" in result ? result.response : result;
      await this.audit.record({
        actorId: request.authPrincipal?.id,
        actorRole: request.authPrincipal?.role,
        action: "auth.two_factor.enrollment.started",
        targetType: "user",
        targetId: request.authPrincipal?.id,
        metadata: { method: "totp" },
      });
      return payload;
    } catch (error) {
      rethrowAuthError(error);
    }
  }

  @Public()
  @SkipThrottle({
    loginIp: true,
    loginAccount: true,
    leadIp: true,
    leadEmail: true,
  })
  @Throttle({ totpIp: {}, totpAccount: {} })
  @Post("totp/verify")
  async verifyTotp(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: {
      setHeader: (name: string, value: string | string[]) => void;
    },
    @Body() body: unknown,
  ) {
    const parsed = TotpVerifyRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException("Invalid TOTP verification");
    }

    try {
      const verifyBody: {
        code: string;
        trustDevice: boolean;
        turnstileToken?: string;
      } = {
        code: parsed.data.code,
        trustDevice: false,
      };
      if (parsed.data.turnstileToken !== undefined) {
        verifyBody.turnstileToken = parsed.data.turnstileToken;
      }
      const result = await this.auth.api.verifyTOTP({
        body: verifyBody,
        headers: nodeHeaders(request),
        returnHeaders: true,
      });
      if ("headers" in result && result.headers instanceof Headers) {
        forwardSetCookies(result.headers, response);
      }
      return "response" in result ? result.response : result;
    } catch (error) {
      rethrowAuthError(error);
    }
  }

  @Public()
  @SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
  @Get("totp/challenge")
  async totpChallenge(@Req() request: AuthenticatedRequest) {
    const authContext = await this.auth.$context;
    const twoFactorCookie = authContext.createAuthCookie("two_factor");
    const cookieHeader =
      typeof request.headers.cookie === "string"
        ? request.headers.cookie
        : undefined;
    const rawCookie = readCookieValue(cookieHeader, twoFactorCookie.name);
    if (!rawCookie) {
      return TotpChallengeResponseSchema.parse({ pending: false });
    }

    const tokenValue = verifySignedCookieValue(rawCookie, authContext.secret);
    if (!tokenValue) {
      return TotpChallengeResponseSchema.parse({ pending: false });
    }

    const verification =
      await authContext.internalAdapter.findVerificationValue(tokenValue);
    const pending = Boolean(
      verification && new Date(verification.expiresAt).getTime() > Date.now(),
    );
    return TotpChallengeResponseSchema.parse({ pending });
  }

  @Public()
  @SkipThrottle({
    loginIp: true,
    loginAccount: true,
    leadIp: true,
    leadEmail: true,
  })
  @Throttle({ totpIp: {}, totpAccount: {} })
  @Post("totp/recovery")
  async recoveryTotp(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: {
      setHeader: (name: string, value: string | string[]) => void;
    },
    @Body() body: unknown,
  ) {
    const parsed = TotpRecoveryRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException("Invalid recovery code");
    }

    try {
      const recoveryBody: {
        code: string;
        trustDevice: boolean;
        disableSession: boolean;
        turnstileToken?: string;
      } = {
        code: parsed.data.code,
        trustDevice: false,
        disableSession: false,
      };
      if (parsed.data.turnstileToken !== undefined) {
        recoveryBody.turnstileToken = parsed.data.turnstileToken;
      }
      const result = await this.auth.api.verifyBackupCode({
        body: recoveryBody,
        headers: nodeHeaders(request),
        returnHeaders: true,
      });
      if ("headers" in result && result.headers instanceof Headers) {
        forwardSetCookies(result.headers, response);
      }
      return "response" in result ? result.response : result;
    } catch (error) {
      rethrowAuthError(error);
    }
  }
}
