import { Controller, Get } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { Public } from "../auth/decorators/public.decorator.js";

@SkipThrottle()
@Controller("health")
export class HealthController {
  @Public()
  @Get()
  health() {
    return { status: "ok" } as const;
  }
}
