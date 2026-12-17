import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import type { Database } from "@incepto/db";
import {
  accounts,
  sessions,
  twoFactors,
  users,
  verifications,
} from "@incepto/db";
import { APIError, betterAuth } from "better-auth";
import { createAuthMiddleware } from "better-auth/api";
import { admin, twoFactor } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";
import type { AuditService } from "./audit/audit.service.js";
import type { TurnstilePort } from "./ports/turnstile.port.js";
import { extractClientIp } from "./rate-limit.js";

export interface BetterAuthEnvironment {
  BETTER_AUTH_SECRET: string;
  BETTER_AUTH_URL: string;
  SITE_URL: string;
  LOCAL_TURNSTILE_BYPASS: "0" | "1";
  AUTH_SESSION_EXPIRES_SECONDS: number;
  AUTH_COOKIE_CACHE_MAX_AGE_SECONDS: number;
  AUTH_TRUST_PROXY_HOPS?: number;
}

export type BetterAuthInstance = ReturnType<typeof createBetterAuth>;

export function createBetterAuth(input: {
  db: Database;
  env: BetterAuthEnvironment;
  turnstile: TurnstilePort;
  audit: AuditService;
}) {
  const isProduction = process.env.NODE_ENV === "production";
  const authOrigin = input.env.BETTER_AUTH_URL.replace(/\/api\/auth\/?$/, "");
  const statement = {
    user: [
      "create",
      "list",
      "set-role",
      "ban",
      "impersonate",
      "delete",
      "set-password",
      "set-email",
      "set-phone",
      "get",
      "update",
    ],
    session: ["list", "revoke", "delete"],
  } as const;
  const ac = createAccessControl(statement);
  const adminRole = ac.newRole({
    user: [...statement.user],
    session: [...statement.session],
  });
  const mentorRole = ac.newRole({});
  const studentRole = ac.newRole({});

  return betterAuth({
    baseURL: authOrigin,
    basePath: "/api/auth",
    secret: input.env.BETTER_AUTH_SECRET,
    trustedOrigins: [input.env.SITE_URL],
    appName: "Incepto Scholars",
    database: drizzleAdapter(input.db, {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
        twoFactor: twoFactors,
      },
      camelCase: false,
    }),
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      requireEmailVerification: false,
      autoSignIn: true,
    },
    session: {
      expiresIn: input.env.AUTH_SESSION_EXPIRES_SECONDS,
      updateAge: 24 * 60 * 60,
      cookieCache: {
        enabled: true,
        maxAge: input.env.AUTH_COOKIE_CACHE_MAX_AGE_SECONDS,
        strategy: "compact",
      },
    },
    advanced: {
      useSecureCookies: isProduction,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: "lax",
        secure: isProduction,
      },
    },
    plugins: [
      admin({
        defaultRole: "student",
        adminRoles: ["admin"],
        defaultBanReason: "Account suspended",
        ac,
        roles: {
          admin: adminRole,
          mentor: mentorRole,
          student: studentRole,
        },
      }),
      twoFactor({
        issuer: "Incepto Scholars",
        skipVerificationOnEnable: false,
        allowPasswordless: false,
        backupCodeOptions: {
          amount: 10,
          length: 10,
          storeBackupCodes: "encrypted",
        },
        accountLockout: {
          enabled: true,
          maxFailedAttempts: 10,
          durationSeconds: 15 * 60,
        },
      }),
    ],
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (
          ctx.path === "/sign-in/email" ||
          ctx.path === "/two-factor/verify-totp" ||
          ctx.path === "/two-factor/verify-backup-code"
        ) {
          const remoteIp = extractClientIp({
            xForwardedFor: ctx.headers?.get("x-forwarded-for"),
            xRealIp: ctx.headers?.get("x-real-ip"),
            trustProxyHops: input.env.AUTH_TRUST_PROXY_HOPS ?? 1,
          });
          const token =
            typeof ctx.body?.turnstileToken === "string"
              ? ctx.body.turnstileToken
              : "";
          if (
            !(await input.turnstile.verify(
              token,
              remoteIp === "unknown" ? undefined : remoteIp,
            ))
          ) {
            throw new APIError("FORBIDDEN", {
              message: "Bot verification failed",
            });
          }
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        const extractedIp = extractClientIp({
          xForwardedFor: ctx.headers?.get("x-forwarded-for"),
          xRealIp: ctx.headers?.get("x-real-ip"),
          trustProxyHops: input.env.AUTH_TRUST_PROXY_HOPS ?? 1,
        });
        const ip = extractedIp === "unknown" ? undefined : extractedIp;
        const userAgent = ctx.headers?.get("user-agent") ?? undefined;

        if (ctx.path === "/sign-in/email") {
          const newSession = ctx.context.newSession;
          if (newSession) {
            await input.audit.record({
              actorId: newSession.user.id,
              actorRole: newSession.user.role as "student" | "mentor" | "admin",
              action: "auth.login.success",
              targetType: "user",
              targetId: newSession.user.id,
              metadata: { method: "password" },
              ipAddress: ip,
              userAgent,
            });
          } else if (
            typeof ctx.context.returned === "object" &&
            ctx.context.returned !== null &&
            !("twoFactorRedirect" in ctx.context.returned)
          ) {
            await input.audit.record({
              action: "auth.login.failure",
              targetType: "auth-entrypoint",
              metadata: { method: "password" },
              ipAddress: ip,
              userAgent,
            });
          }
        }

        if (
          ctx.path === "/two-factor/verify-totp" ||
          ctx.path === "/two-factor/verify-backup-code"
        ) {
          const newSession = ctx.context.newSession;
          if (newSession) {
            await input.audit.record({
              actorId: newSession.user.id,
              actorRole: newSession.user.role as "student" | "mentor" | "admin",
              action:
                ctx.path === "/two-factor/verify-backup-code"
                  ? "auth.two_factor.recovery.used"
                  : "auth.two_factor.verified",
              targetType: "user",
              targetId: newSession.user.id,
              metadata: { success: true },
              ipAddress: ip,
              userAgent,
            });
          }
        }
      }),
    },
  });
}
