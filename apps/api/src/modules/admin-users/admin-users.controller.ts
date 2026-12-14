import {
  ProvisionAdminUserRequestSchema,
  UpdateAdminUserRoleRequestSchema,
  UpdateAdminUserStatusRequestSchema,
} from "@incepto/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Req,
} from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";
import { AdminUsersService } from "./admin-users.service.js";

function requirePrincipal(request: AuthenticatedRequest) {
  const principal = request.authPrincipal;
  if (!principal) {
    throw new BadRequestException("Missing authenticated principal.");
  }
  return { id: principal.id, role: principal.role };
}

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("admin/users")
export class AdminUsersController {
  constructor(
    @Inject(AdminUsersService) private readonly service: AdminUsersService,
  ) {}

  @Get()
  @Roles("admin")
  listUsers() {
    return this.service.listUsers();
  }

  @Post()
  @Roles("admin")
  provisionUser(@Body() body: unknown, @Req() request: AuthenticatedRequest) {
    const parsed = ProvisionAdminUserRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.provisionUser(parsed.data, requirePrincipal(request));
  }

  @Patch(":id/role")
  @Roles("admin")
  updateRole(
    @Param("id") id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = UpdateAdminUserRoleRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.updateRole(
      id,
      parsed.data.role,
      requirePrincipal(request),
    );
  }

  @Patch(":id/status")
  @Roles("admin")
  updateStatus(
    @Param("id") id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = UpdateAdminUserStatusRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.updateStatus(
      id,
      parsed.data.suspended,
      requirePrincipal(request),
    );
  }

  @Post(":id/reset-totp")
  @Roles("admin")
  resetTotp(@Param("id") id: string, @Req() request: AuthenticatedRequest) {
    return this.service.resetTotp(id, requirePrincipal(request));
  }
}
