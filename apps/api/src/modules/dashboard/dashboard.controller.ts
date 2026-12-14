import { Controller, Get, Inject } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";
import { DashboardService } from "./dashboard.service.js";

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("dashboard")
export class DashboardController {
  constructor(
    @Inject(DashboardService) private readonly service: DashboardService,
  ) {}

  @Get("home")
  @Roles("admin", "mentor")
  getHome() {
    return this.service.getHome();
  }
}
