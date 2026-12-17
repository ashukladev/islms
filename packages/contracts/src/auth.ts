import { z } from "zod";

export const UserRoleSchema = z.enum(["student", "mentor", "admin"]);
export type UserRole = z.infer<typeof UserRoleSchema>;

export const LoginRequestSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(12).max(128),
  turnstileToken: z.string().min(1).max(4096).optional(),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

export const TotpSetupRequestSchema = z.object({
  password: z.string().min(12).max(128),
});
export type TotpSetupRequest = z.infer<typeof TotpSetupRequestSchema>;

export const TotpVerifyRequestSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[0-9]{6}$/),
  turnstileToken: z.string().min(1).max(4096).optional(),
});
export type TotpVerifyRequest = z.infer<typeof TotpVerifyRequestSchema>;

export const TotpRecoveryRequestSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9-]{8,24}$/),
  turnstileToken: z.string().min(1).max(4096).optional(),
});
export type TotpRecoveryRequest = z.infer<typeof TotpRecoveryRequestSchema>;

export const TotpChallengeResponseSchema = z.object({
  pending: z.boolean(),
});
export type TotpChallengeResponse = z.infer<typeof TotpChallengeResponseSchema>;

export const PrincipalSchema = z.object({
  id: z.string().min(1),
  role: UserRoleSchema,
  twoFactorEnabled: z.boolean(),
  suspended: z.boolean(),
  emailVerified: z.boolean(),
});
export type Principal = z.infer<typeof PrincipalSchema>;

export const SessionResponseSchema = z.object({
  authenticated: z.boolean(),
  principal: PrincipalSchema.nullable(),
});
export type SessionResponse = z.infer<typeof SessionResponseSchema>;

export const LogoutResponseSchema = z.object({
  success: z.literal(true),
});
export type LogoutResponse = z.infer<typeof LogoutResponseSchema>;
