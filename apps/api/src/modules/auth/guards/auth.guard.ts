import {
  type CanActivate,
  type ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { AuthenticatedRequest, AuthPrincipal } from "../auth.types.js";
import type { BetterAuthInstance } from "../better-auth.js";
import { PUBLIC_ROUTE_KEY } from "../decorators/public.decorator.js";

export const BETTER_AUTH = Symbol("BETTER_AUTH");

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(BETTER_AUTH) private readonly auth: BetterAuthInstance,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      PUBLIC_ROUTE_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const headers = new Headers();
    for (const [key, value] of Object.entries(request.headers ?? {})) {
      if (typeof value === "string") {
        headers.set(key, value);
      } else if (Array.isArray(value)) {
        headers.set(key, value.join(", "));
      }
    }

    const result = await this.auth.api.getSession({
      query: { disableCookieCache: true, disableRefresh: true },
      headers,
    });
    if (!result?.session || !result.user) {
      throw new UnauthorizedException("Authentication required");
    }

    const role = (result.user as { role?: string }).role;
    if (role !== "student" && role !== "mentor" && role !== "admin") {
      throw new UnauthorizedException("Invalid account role");
    }

    if ((result.user as { banned?: boolean }).banned) {
      throw new UnauthorizedException("Account suspended");
    }

    request.authPrincipal = {
      id: result.user.id,
      role,
      twoFactorEnabled:
        (result.user as { twoFactorEnabled?: boolean }).twoFactorEnabled ===
        true,
      suspended: (result.user as { banned?: boolean }).banned === true,
      emailVerified:
        (result.user as { emailVerified?: boolean }).emailVerified === true,
    } satisfies AuthPrincipal;
    return true;
  }
}
