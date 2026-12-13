import { z } from "zod";

const apiEnvSchema = z.object({
  API_PORT: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(1).max(65535)),
});

const webEnvSchema = z.object({
  SITE_URL: z.url({ protocol: /^https?$/ }),
});

export function parseApiEnv(env: Record<string, string | undefined>) {
  return apiEnvSchema.parse(env);
}

export function parseWebEnv(env: Record<string, string | undefined>) {
  return webEnvSchema.parse(env);
}
