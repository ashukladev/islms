import { CreateScholarVaultItemRequestSchema } from "@incepto/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
} from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";
import { ScholarVaultService } from "./scholar-vault.service.js";

function requirePrincipal(request: AuthenticatedRequest) {
  const principal = request.authPrincipal;
  if (!principal) {
    throw new BadRequestException("Missing authenticated principal.");
  }
  return { id: principal.id, role: principal.role };
}

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("scholar-vault")
export class ScholarVaultController {
  constructor(
    @Inject(ScholarVaultService) private readonly service: ScholarVaultService,
  ) {}

  @Get()
  @Roles("admin", "mentor", "student")
  listItems(
    @Req() request: AuthenticatedRequest,
    @Query("studentId") studentId?: string,
  ) {
    return this.service.listItems(requirePrincipal(request), studentId);
  }

  @Post()
  @Roles("admin", "mentor")
  createItem(@Body() body: unknown, @Req() request: AuthenticatedRequest) {
    const parsed = CreateScholarVaultItemRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.createItem(parsed.data, requirePrincipal(request));
  }

  @Delete(":id")
  @Roles("admin", "mentor")
  removeItem(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.removeItem(id, requirePrincipal(request));
  }
}
