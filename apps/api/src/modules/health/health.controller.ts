import { Controller, Get } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { Public } from "../auth/decorators/public.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("health")
export class HealthController {
  @Public()
  @Get()
  health() {
    return { status: "ok" } as const;
  }
}
