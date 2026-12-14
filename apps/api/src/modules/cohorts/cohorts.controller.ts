import {
  BulkAssignMentorRequestSchema,
  CreateCohortRequestSchema,
  UpdateCohortRequestSchema,
} from "@incepto/contracts";
import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  Res,
} from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";
import { CohortsService } from "./cohorts.service.js";

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("cohorts")
@Roles("admin")
export class CohortsController {
  constructor(
    @Inject(CohortsService) private readonly service: CohortsService,
  ) {}

  @Get()
  listCohorts() {
    return this.service.listCohorts();
  }

  @Post()
  createCohort(@Body() body: unknown, @Req() request: AuthenticatedRequest) {
    const parsed = CreateCohortRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const principal = request.authPrincipal;
    if (!principal) {
      throw new BadRequestException("Missing authenticated principal.");
    }
    return this.service.createCohort(parsed.data, {
      id: principal.id,
      role: principal.role,
    });
  }

  @Patch(":id")
  updateCohort(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = UpdateCohortRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const principal = request.authPrincipal;
    if (!principal) {
      throw new BadRequestException("Missing authenticated principal.");
    }
    return this.service.updateCohort(id, parsed.data, {
      id: principal.id,
      role: principal.role,
    });
  }

  @Post(":id/assign-mentor")
  bulkAssignMentor(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = BulkAssignMentorRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    const principal = request.authPrincipal;
    if (!principal) {
      throw new BadRequestException("Missing authenticated principal.");
    }
    return this.service.bulkAssignMentor(id, parsed.data, {
      id: principal.id,
      role: principal.role,
    });
  }

  @Get(":id/export")
  async exportCsv(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
    @Res()
    response: {
      setHeader: (name: string, value: string) => void;
      send: (body: string) => void;
    },
  ) {
    const principal = request.authPrincipal;
    if (!principal) {
      throw new BadRequestException("Missing authenticated principal.");
    }
    const { filename, csv } = await this.service.exportCohortCsv(id, {
      id: principal.id,
      role: principal.role,
    });
    response.setHeader("Content-Type", "text/csv; charset=utf-8");
    response.setHeader(
      "Content-Disposition",
      `attachment; filename="${filename}"`,
    );
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.send(csv);
  }
}
