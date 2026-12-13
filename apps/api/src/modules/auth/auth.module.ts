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
import { TURNSTILE_PORT } from "./ports/turnstile.port.js";

function forwardedIp(req: Record<string, unknown>): string {
  const headers = req.headers as
    | Record<string, string | string[] | undefined>
    | undefined;
  const forwarded = headers?.["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  if (typeof headers?.["x-real-ip"] === "string") {
    return headers["x-real-ip"];
  }
  return typeof req.ip === "string" ? req.ip : "unknown";
}

function accountKey(
  req: Record<string, unknown>,
  cookieHashName: string,
): string {
  const body = req.body as Record<string, unknown> | undefined;
  if (typeof body?.email === "string") {
    return `account:${body.email.trim().toLowerCase()}`;
  }
  const headers = req.headers as
    | Record<string, string | string[] | undefined>
    | undefined;
  const cookie = headers?.cookie;
  if (typeof cookie === "string") {
    let hash = 0;
    for (let index = 0; index < cookie.length; index += 1) {
      hash = (hash * 31 + cookie.charCodeAt(index)) | 0;
    }
    return `${cookieHashName}:${hash}`;
  }
  return `${cookieHashName}:unknown`;
}

@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [
        {
          name: "loginIp",
          ttl:
            (Number(process.env.AUTH_LOGIN_RATE_WINDOW_SECONDS) || 60) * 1000,
          limit: Number(process.env.AUTH_LOGIN_RATE_LIMIT) || 5,
        },
        {
          name: "loginAccount",
          ttl:
            (Number(process.env.AUTH_LOGIN_RATE_WINDOW_SECONDS) || 60) * 1000,
          limit: Number(process.env.AUTH_LOGIN_RATE_LIMIT) || 5,
        },
        {
          name: "totpIp",
          ttl:
            (Number(process.env.AUTH_TOTP_RATE_WINDOW_SECONDS) || 300) * 1000,
          limit: Number(process.env.AUTH_TOTP_RATE_LIMIT) || 5,
        },
        {
          name: "totpAccount",
          ttl:
            (Number(process.env.AUTH_TOTP_RATE_WINDOW_SECONDS) || 300) * 1000,
          limit: Number(process.env.AUTH_TOTP_RATE_LIMIT) || 5,
        },
      ],
      getTracker: (req) => forwardedIp(req),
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
      useFactory: () =>
        new CloudflareTurnstileAdapter(
          parseApiEnv(process.env).TURNSTILE_SECRET_KEY,
        ),
    },
    AuditRepository,
    AuditService,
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
    { provide: APP_GUARD, useExisting: AuthGuard },
    { provide: APP_GUARD, useExisting: RolesGuard },
    { provide: APP_GUARD, useExisting: ThrottlerGuard },
  ],
  exports: [BETTER_AUTH, AuthService],
})
export class AuthModule {}
