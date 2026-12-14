import {
  AttachMeetUrlRequestSchema,
  CalendarMonthQuerySchema,
  CancelSessionRequestSchema,
  CreateSessionRequestSchema,
  SessionStatusSchema,
  UpdateSessionRequestSchema,
  UpsertSessionNotesRequestSchema,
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
  Put,
  Query,
  Req,
} from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";
import { SessionsService } from "./sessions.service.js";

function requirePrincipal(request: AuthenticatedRequest) {
  const principal = request.authPrincipal;
  if (!principal) {
    throw new BadRequestException("Missing authenticated principal.");
  }
  return { id: principal.id, role: principal.role };
}

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("sessions")
export class SessionsController {
  constructor(
    @Inject(SessionsService) private readonly service: SessionsService,
  ) {}

  @Get()
  @Roles("admin", "mentor", "student")
  listSessions(
    @Req() request: AuthenticatedRequest,
    @Query("studentId") studentId?: string,
    @Query("phaseId") phaseId?: string,
    @Query("status") status?: string,
    @Query("missingMeetOnly") missingMeetOnly?: string,
  ) {
    const parsedStatus = status
      ? SessionStatusSchema.safeParse(status)
      : undefined;
    if (parsedStatus && !parsedStatus.success) {
      throw new BadRequestException("Invalid session status filter.");
    }
    return this.service.listSessions(requirePrincipal(request), {
      ...(studentId ? { studentId } : {}),
      ...(phaseId ? { phaseId } : {}),
      ...(parsedStatus?.data ? { status: parsedStatus.data } : {}),
      missingMeetOnly: missingMeetOnly === "true",
    });
  }

  @Get("calendar")
  @Roles("admin", "mentor", "student")
  getCalendarMonth(
    @Query() query: Record<string, unknown>,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = CalendarMonthQuerySchema.safeParse(query);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.getCalendarMonth(
      parsed.data,
      requirePrincipal(request),
    );
  }

  @Get("workload")
  @Roles("admin", "mentor")
  getMentorWorkload(@Req() request: AuthenticatedRequest) {
    return this.service.getMentorWorkload(requirePrincipal(request));
  }

  @Get(":id")
  @Roles("admin", "mentor", "student")
  getSessionById(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.getSessionById(id, requirePrincipal(request));
  }

  @Post()
  @Roles("admin")
  createSession(@Body() body: unknown, @Req() request: AuthenticatedRequest) {
    const parsed = CreateSessionRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.createSession(parsed.data, requirePrincipal(request));
  }

  @Patch(":id")
  @Roles("admin", "mentor")
  updateSession(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = UpdateSessionRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.updateSession(
      id,
      parsed.data,
      requirePrincipal(request),
    );
  }

  @Patch(":id/meet-url")
  @Roles("admin", "mentor")
  attachMeetUrl(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = AttachMeetUrlRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.attachMeetUrl(
      id,
      parsed.data.meetUrl,
      requirePrincipal(request),
    );
  }

  @Post(":id/complete")
  @Roles("admin", "mentor")
  completeSession(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.completeSession(id, requirePrincipal(request));
  }

  @Post(":id/cancel")
  @Roles("admin", "mentor")
  cancelSession(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = CancelSessionRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.cancelSession(
      id,
      parsed.data.reason,
      requirePrincipal(request),
    );
  }

  @Get(":id/notes")
  @Roles("admin", "mentor", "student")
  getSessionNotes(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.getSessionNotes(id, requirePrincipal(request));
  }

  @Put(":id/notes")
  @Roles("admin", "mentor")
  upsertSessionNotes(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = UpsertSessionNotesRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.upsertSessionNotes(
      id,
      parsed.data,
      requirePrincipal(request),
    );
  }
}
