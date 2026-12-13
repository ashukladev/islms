import {
  LoginRequestSchema,
  SessionResponseSchema,
  TotpSetupRequestSchema,
  TotpVerifyRequestSchema,
} from "@incepto/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { AuditService } from "./audit/audit.service.js";
import type { AuthenticatedRequest } from "./auth.types.js";
import type { BetterAuthInstance } from "./better-auth.js";
import { AdminTwoFactorSetup } from "./decorators/admin-two-factor-setup.decorator.js";
import { Public } from "./decorators/public.decorator.js";
import { Roles } from "./decorators/roles.decorator.js";
import { BETTER_AUTH } from "./guards/auth.guard.js";
import type { TurnstilePort } from "./ports/turnstile.port.js";
import { TURNSTILE_PORT } from "./ports/turnstile.port.js";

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

@Controller("auth")
export class AuthController {
  constructor(
    @Inject(BETTER_AUTH) private readonly auth: BetterAuthInstance,
    @Inject(TURNSTILE_PORT) private readonly turnstile: TurnstilePort,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  @Public()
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

    const remoteIp =
      typeof request.headers["x-forwarded-for"] === "string"
        ? request.headers["x-forwarded-for"].split(",")[0]?.trim()
        : typeof request.headers["x-real-ip"] === "string"
          ? request.headers["x-real-ip"]
          : undefined;
    if (!(await this.turnstile.verify(parsed.data.turnstileToken, remoteIp))) {
      throw new BadRequestException("Bot verification failed");
    }

    try {
      const signInBody = {
        email: parsed.data.email,
        password: parsed.data.password,
        turnstileToken: parsed.data.turnstileToken,
      };
      const result = await this.auth.api.signInEmail({
        body: signInBody,
        headers: nodeHeaders(request),
        returnHeaders: true,
      });
      const resultHeaders =
        "headers" in result && result.headers instanceof Headers
          ? result.headers
          : new Headers();
      forwardSetCookies(resultHeaders, response);
      return "response" in result ? result.response : result;
    } catch (error) {
      await this.audit.record({
        action: "auth.login.failure",
        targetType: "auth-entrypoint",
        metadata: { method: "password" },
        ipAddress: remoteIp,
        userAgent:
          typeof request.headers["user-agent"] === "string"
            ? request.headers["user-agent"]
            : undefined,
      });
      throw error;
    }
  }

  @Get("session")
  async session(@Req() request: AuthenticatedRequest) {
    return SessionResponseSchema.parse({
      authenticated: true,
      principal: request.authPrincipal ?? null,
    });
  }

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
      ipAddress:
        typeof request.headers["x-forwarded-for"] === "string"
          ? request.headers["x-forwarded-for"].split(",")[0]?.trim()
          : undefined,
      userAgent:
        typeof request.headers["user-agent"] === "string"
          ? request.headers["user-agent"]
          : undefined,
    });
    return { success: true as const };
  }

  @Roles("admin")
  @AdminTwoFactorSetup()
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
  }

  @Public()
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

    const remoteIp =
      typeof request.headers["x-forwarded-for"] === "string"
        ? request.headers["x-forwarded-for"].split(",")[0]?.trim()
        : undefined;
    if (!(await this.turnstile.verify(parsed.data.turnstileToken, remoteIp))) {
      throw new BadRequestException("Bot verification failed");
    }

    const result = await this.auth.api.verifyTOTP({
      body: { code: parsed.data.code, trustDevice: false },
      headers: nodeHeaders(request),
      returnHeaders: true,
    });
    if ("headers" in result && result.headers instanceof Headers) {
      forwardSetCookies(result.headers, response);
    }
    return "response" in result ? result.response : result;
  }

  @Public()
  @Throttle({ totpIp: {}, totpAccount: {} })
  @Post("totp/recovery")
  async recoveryTotp(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: {
      setHeader: (name: string, value: string | string[]) => void;
    },
    @Body() body: unknown,
  ) {
    const parsed = TotpVerifyRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException("Invalid recovery code");
    }

    const remoteIp =
      typeof request.headers["x-forwarded-for"] === "string"
        ? request.headers["x-forwarded-for"].split(",")[0]?.trim()
        : undefined;
    if (!(await this.turnstile.verify(parsed.data.turnstileToken, remoteIp))) {
      throw new BadRequestException("Bot verification failed");
    }

    const result = await this.auth.api.verifyBackupCode({
      body: {
        code: parsed.data.code,
        trustDevice: false,
        disableSession: false,
      },
      headers: nodeHeaders(request),
      returnHeaders: true,
    });
    if ("headers" in result && result.headers instanceof Headers) {
      forwardSetCookies(result.headers, response);
    }
    return "response" in result ? result.response : result;
  }
}
