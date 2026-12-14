import type { UserRole } from "@incepto/contracts";

export interface AuthPrincipal {
  id: string;
  role: UserRole;
  twoFactorEnabled: boolean;
  suspended: boolean;
  emailVerified: boolean;
}

export interface AuthenticatedRequest {
  authPrincipal?: AuthPrincipal;
  ip?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: Record<string, unknown>;
  cookies?: Record<string, string>;
}
