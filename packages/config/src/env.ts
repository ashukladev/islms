import { z } from "zod";

const apiEnvSchema = z.object({
  API_PORT: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(65535)),
  SITE_URL: z.url({ protocol: /^https?$/ }),
  DATABASE_URL: z.string().regex(/^postgres(?:ql)?:\/\/[^ ]+$/),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
  TURNSTILE_SECRET_KEY: z.string().min(1),
  TURNSTILE_SITE_KEY: z.string().min(1),
  LOCAL_TURNSTILE_BYPASS: z.enum(["0", "1"]).default("0"),
  OPERATOR_MODE: z.enum(["0", "1"]).default("0"),
  AUTH_SESSION_EXPIRES_SECONDS: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().positive())
    .default(604800),
  AUTH_COOKIE_CACHE_MAX_AGE_SECONDS: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().positive())
    .default(300),
  AUTH_LOGIN_RATE_LIMIT: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().positive())
    .default(30),
  AUTH_LOGIN_RATE_WINDOW_SECONDS: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().positive())
    .default(60),
  AUTH_TOTP_RATE_LIMIT: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().positive())
    .default(20),
  AUTH_TOTP_RATE_WINDOW_SECONDS: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().positive())
    .default(60),
  AUTH_TRUST_PROXY_HOPS: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(0).max(3))
    .default(1),
  UPLOADS_DIR: z.string().min(1).default("./uploads"),
});

const webEnvSchema = z.object({
  SITE_URL: z.url({ protocol: /^https?$/ }),
  API_PROXY_URL: z
    .url({ protocol: /^https?$/ })
    .default("http://127.0.0.1:3001"),
});

export function parseApiEnv(env: Record<string, string | undefined>) {
  return apiEnvSchema.parse(env);
}

export function parseWebEnv(env: Record<string, string | undefined>) {
  return webEnvSchema.parse(env);
}
