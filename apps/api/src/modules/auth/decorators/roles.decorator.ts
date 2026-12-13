import type { UserRole } from "@incepto/contracts";
import { SetMetadata } from "@nestjs/common";

export const ROLES_KEY = "authRoles";
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_KEY, roles);
