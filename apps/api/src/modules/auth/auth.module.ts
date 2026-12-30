import { parseApiEnv } from "@incepto/config/env";
import { createDatabase, type Database } from "@incepto/db";
import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { CloudflareTurnstileAdapter } from "./adapters/cloudflare-turnstile.adapter.js";
import { AuditRepository } from "./audit/audit.repository.js";
import { AuditService } from "./audit/audit.service.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";
import { createBetterAuth } from "./better-auth.js";
import { AUTH_DATABASE } from "./database.token.js";
import { AuthGuard, BETTER_AUTH } from "./guards/auth.guard.js";
import { RolesGuard } from "./guards/roles.guard.js";
import { LoginLockoutService } from "./login-lockout.service.js";
import { TURNSTILE_PORT } from "./ports/turnstile.port.js";
import { accountKey, forwardedIp } from "./rate-limit.js";

function trustProxyHops(): number {
  const parsed = Number(process.env.AUTH_TRUST_PROXY_HOPS);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 1;
}

@Module({
  imports: [
    ThrottlerModule.forRoot({
      errorMessage: "Too many attempts. Please wait a moment and try again.",
      throttlers: [
        {
          name: "loginIp",
          ttl:
            (Number(process.env.AUTH_LOGIN_RATE_WINDOW_SECONDS) || 60) * 1000,
          limit: Number(process.env.AUTH_LOGIN_RATE_LIMIT) || 15,
        },
        {
          name: "loginAccount",
          ttl:
            (Number(process.env.AUTH_LOGIN_RATE_WINDOW_SECONDS) || 60) * 1000,
          limit: Number(process.env.AUTH_LOGIN_RATE_LIMIT) || 15,
        },
        {
          name: "totpIp",
          ttl: (Number(process.env.AUTH_TOTP_RATE_WINDOW_SECONDS) || 60) * 1000,
          limit: Number(process.env.AUTH_TOTP_RATE_LIMIT) || 20,
        },
        {
          name: "totpAccount",
          ttl: (Number(process.env.AUTH_TOTP_RATE_WINDOW_SECONDS) || 60) * 1000,
          limit: Number(process.env.AUTH_TOTP_RATE_LIMIT) || 20,
        },
        {
          name: "leadIp",
          ttl: (Number(process.env.LEAD_RATE_WINDOW_SECONDS) || 60) * 1000,
          limit: Number(process.env.LEAD_RATE_LIMIT) || 10,
        },
        {
          name: "leadEmail",
          ttl: (Number(process.env.LEAD_RATE_WINDOW_SECONDS) || 60) * 1000,
          limit: Number(process.env.LEAD_RATE_LIMIT) || 10,
        },
      ],
      getTracker: (req) => forwardedIp(req, trustProxyHops()),
      generateKey: (context, tracker, name) => {
        const request = context
          .switchToHttp()
          .getRequest<Record<string, unknown>>();
        if (name === "loginAccount") {
          return accountKey(request, "login");
        }
        if (name === "totpAccount") {
          return accountKey(request, "totp");
        }
        if (name === "leadEmail") {
          return accountKey(request, "lead");
        }
        return `${name}:${tracker}`;
      },
    }),
  ],
  controllers: [AuthController],
  providers: [
    {
      provide: AUTH_DATABASE,
      useFactory: () =>
        createDatabase(parseApiEnv(process.env).DATABASE_URL).db,
    },
    {
      provide: TURNSTILE_PORT,
      useFactory: () => {
        const env = parseApiEnv(process.env);
        return new CloudflareTurnstileAdapter(
          env.TURNSTILE_SECRET_KEY ?? "",
          "https://challenges.cloudflare.com/turnstile/v0/siteverify",
          env.LOCAL_TURNSTILE_BYPASS === "1",
          env.TURNSTILE_ENABLED === "1",
        );
      },
    },
    AuditRepository,
    AuditService,
    LoginLockoutService,
    {
      provide: BETTER_AUTH,
      inject: [AUTH_DATABASE, TURNSTILE_PORT, AuditService],
      useFactory: (
        database: Database,
        turnstile: CloudflareTurnstileAdapter,
        audit: AuditService,
      ) =>
        createBetterAuth({
          db: database,
          env: parseApiEnv(process.env),
          turnstile,
          audit,
        }),
    },
    AuthService,
    AuthGuard,
    RolesGuard,
    ThrottlerGuard,
    { provide: APP_GUARD, useExisting: AuthGuard },
    { provide: APP_GUARD, useExisting: RolesGuard },
    { provide: APP_GUARD, useExisting: ThrottlerGuard },
  ],
  exports: [
    AUTH_DATABASE,
    AuditService,
    BETTER_AUTH,
    AuthService,
    TURNSTILE_PORT,
  ],
})
export class AuthModule {}
