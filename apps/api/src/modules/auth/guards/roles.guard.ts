import type { UserRole } from "@incepto/contracts";
import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { AuthenticatedRequest } from "../auth.types.js";
import { ADMIN_TWO_FACTOR_SETUP_KEY } from "../decorators/admin-two-factor-setup.decorator.js";
import { ROLES_KEY } from "../decorators/roles.decorator.js";

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles =
      this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) ?? [];
    if (requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const principal = request.authPrincipal;
    if (!principal) {
      throw new ForbiddenException("Principal unavailable");
    }
    if (!requiredRoles.includes(principal.role)) {
      throw new ForbiddenException("Role not permitted");
    }

    const allowAdminSetup =
      this.reflector.getAllAndOverride<boolean>(ADMIN_TWO_FACTOR_SETUP_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) === true;
    if (principal.role === "admin" && !allowAdminSetup) {
      if (!principal.twoFactorEnabled) {
        throw new ForbiddenException("Admin TOTP setup required");
      }
    }

    return true;
  }
}
