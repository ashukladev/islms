import { Controller, Get, Inject, Param } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";
import { ProgrammesService } from "./programmes.service.js";

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("programmes")
@Roles("admin", "mentor")
export class ProgrammesController {
  constructor(
    @Inject(ProgrammesService) private readonly service: ProgrammesService,
  ) {}

  @Get()
  listProgrammes() {
    return this.service.listProgrammes();
  }

  @Get(":slug")
  getProgramme(@Param("slug") slug: string) {
    return this.service.getProgrammeBySlug(slug);
  }
}
