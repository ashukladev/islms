import {
  BadRequestException,
  Controller,
  Get,
  Inject,
  Query,
  Req,
} from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";
import { AchievementsService } from "./achievements.service.js";

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("achievements")
export class AchievementsController {
  constructor(
    @Inject(AchievementsService) private readonly service: AchievementsService,
  ) {}

  @Get()
  @Roles("admin", "mentor", "student")
  listOverview(
    @Req() request: AuthenticatedRequest,
    @Query("studentId") studentId?: string,
  ) {
    const principal = request.authPrincipal;
    if (!principal) {
      throw new BadRequestException("Missing authenticated principal.");
    }
    return this.service.listOverview(
      { id: principal.id, role: principal.role },
      studentId,
    );
  }
}
