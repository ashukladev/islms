import { z } from "zod";

function emptyToUndefined(value: unknown): unknown {
  return typeof value === "string" && value.trim() === "" ? undefined : value;
}

const apiEnvSchema = z
  .object({
    API_PORT: z
      .string()
      .regex(/^\d+$/)
      .transform(Number)
      .pipe(z.number().int().min(1).max(65535)),
    SITE_URL: z.url({ protocol: /^https?$/ }),
    DATABASE_URL: z.string().regex(/^postgres(?:ql)?:\/\/[^ ]+$/),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url({ protocol: /^https?$/ }),
    TURNSTILE_ENABLED: z.enum(["0", "1"]).default("0"),
    TURNSTILE_SECRET_KEY: z.preprocess(
      emptyToUndefined,
      z.string().min(1).optional(),
    ),
    TURNSTILE_SITE_KEY: z.preprocess(
      emptyToUndefined,
      z.string().min(1).optional(),
    ),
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
      .default(15),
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
    AUTH_LOCKOUT_MAX_ATTEMPTS: z
      .string()
      .regex(/^\d+$/)
      .transform(Number)
      .pipe(z.number().int().positive())
      .default(5),
    AUTH_LOCKOUT_DURATION_SECONDS: z
      .string()
      .regex(/^\d+$/)
      .transform(Number)
      .pipe(z.number().int().positive())
      .default(900),
    AUTH_TRUST_PROXY_HOPS: z
      .string()
      .regex(/^\d+$/)
      .transform(Number)
      .pipe(z.number().int().min(0).max(3))
      .default(1),
    BOOTSTRAP_ADMIN_EMAIL: z.preprocess(
      emptyToUndefined,
      z.string().trim().toLowerCase().pipe(z.email()).optional(),
    ),
    BOOTSTRAP_ADMIN_PASSWORD: z.preprocess(
      emptyToUndefined,
      z.string().min(12).max(128).optional(),
    ),
    BOOTSTRAP_ADMIN_NAME: z.preprocess(
      emptyToUndefined,
      z.string().trim().min(1).max(120).default("Incepto Administrator"),
    ),
    GOOGLE_CLIENT_ID: z.preprocess(
      emptyToUndefined,
      z.string().min(1).optional(),
    ),
    RESEND_API_KEY: z.preprocess(
      emptyToUndefined,
      z.string().min(1).optional(),
    ),
    LEAD_OTP_FROM_EMAIL: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .min(3)
        .default("Incepto Scholars <no-reply@inceptoscholars.com>"),
    ),
    LOCAL_LEAD_OTP_DEV_BYPASS: z.enum(["0", "1"]).default("0"),
    GOOGLE_SHEETS_SYNC_ENABLED: z.enum(["0", "1"]).default("0"),
    GOOGLE_SHEETS_SPREADSHEET_ID: z.preprocess(
      emptyToUndefined,
      z.string().min(1).optional(),
    ),
    GOOGLE_SHEETS_SHEET_NAME: z.preprocess(
      emptyToUndefined,
      z.string().min(1).default("Form Responses 1"),
    ),
    GOOGLE_SERVICE_ACCOUNT_EMAIL: z.preprocess(
      emptyToUndefined,
      z.string().trim().pipe(z.email()).optional(),
    ),
    GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY: z.preprocess(
      emptyToUndefined,
      z.string().min(1).optional(),
    ),
    LEAD_RATE_LIMIT: z
      .string()
      .regex(/^\d+$/)
      .transform(Number)
      .pipe(z.number().int().positive())
      .default(10),
    LEAD_RATE_WINDOW_SECONDS: z
      .string()
      .regex(/^\d+$/)
      .transform(Number)
      .pipe(z.number().int().positive())
      .default(60),
    UPLOADS_DIR: z.string().min(1).default("./uploads"),
  })
  .superRefine((data, ctx) => {
    if (data.TURNSTILE_ENABLED === "1") {
      if (!data.TURNSTILE_SECRET_KEY) {
        ctx.addIssue({
          code: "custom",
          path: ["TURNSTILE_SECRET_KEY"],
          message: "TURNSTILE_SECRET_KEY is required when TURNSTILE_ENABLED=1",
        });
      }
      if (!data.TURNSTILE_SITE_KEY) {
        ctx.addIssue({
          code: "custom",
          path: ["TURNSTILE_SITE_KEY"],
          message: "TURNSTILE_SITE_KEY is required when TURNSTILE_ENABLED=1",
        });
      }
    }
    if (data.GOOGLE_SHEETS_SYNC_ENABLED === "1") {
      if (!data.GOOGLE_SHEETS_SPREADSHEET_ID) {
        ctx.addIssue({
          code: "custom",
          path: ["GOOGLE_SHEETS_SPREADSHEET_ID"],
          message:
            "GOOGLE_SHEETS_SPREADSHEET_ID is required when GOOGLE_SHEETS_SYNC_ENABLED=1",
        });
      }
      if (!data.GOOGLE_SERVICE_ACCOUNT_EMAIL) {
        ctx.addIssue({
          code: "custom",
          path: ["GOOGLE_SERVICE_ACCOUNT_EMAIL"],
          message:
            "GOOGLE_SERVICE_ACCOUNT_EMAIL is required when GOOGLE_SHEETS_SYNC_ENABLED=1",
        });
      }
      if (!data.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY) {
        ctx.addIssue({
          code: "custom",
          path: ["GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY"],
          message:
            "GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY is required when GOOGLE_SHEETS_SYNC_ENABLED=1",
        });
      }
    }
  });

const webEnvSchema = z.object({
  SITE_URL: z.url({ protocol: /^https?$/ }),
  API_PROXY_URL: z
    .url({ protocol: /^https?$/ })
    .default("http://127.0.0.1:3001"),
  TURNSTILE_ENABLED: z.enum(["0", "1"]).default("0"),
  TURNSTILE_SITE_KEY: z.preprocess(
    emptyToUndefined,
    z.string().min(1).optional(),
  ),
  GOOGLE_CLIENT_ID: z.preprocess(
    emptyToUndefined,
    z.string().min(1).optional(),
  ),
  LOCAL_LEAD_OTP_DEV_BYPASS: z.enum(["0", "1"]).default("0"),
});

export function parseApiEnv(env: Record<string, string | undefined>) {
  return apiEnvSchema.parse(env);
}

export function parseWebEnv(env: Record<string, string | undefined>) {
  return webEnvSchema.parse(env);
}
