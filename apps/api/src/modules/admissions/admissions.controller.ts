import {
  CreateApplicationRequestSchema,
  TransitionApplicationRequestSchema,
} from "@incepto/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
} from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";
import { AdmissionsService } from "./admissions.service.js";

function requirePrincipal(request: AuthenticatedRequest) {
  const principal = request.authPrincipal;
  if (!principal) {
    throw new BadRequestException("Missing authenticated principal.");
  }
  return { id: principal.id, role: principal.role };
}

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("applications")
@Roles("admin")
export class AdmissionsController {
  constructor(
    @Inject(AdmissionsService) private readonly service: AdmissionsService,
  ) {}

  @Get()
  listApplications() {
    return this.service.listApplications();
  }

  @Get(":id")
  getApplicationDetail(@Param("id", ParseUUIDPipe) id: string) {
    return this.service.getApplicationDetail(id);
  }

  @Post()
  createApplication(
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = CreateApplicationRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.createApplication(
      parsed.data,
      requirePrincipal(request),
    );
  }

  @Post(":id/transition")
  transitionApplication(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = TransitionApplicationRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.transitionApplication(
      id,
      parsed.data,
      requirePrincipal(request),
    );
  }
}
