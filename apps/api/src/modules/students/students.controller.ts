import {
  EnrolStudentRequestSchema,
  PhaseResumeRevisitRequestSchema,
  ReassignEnrolmentRequestSchema,
  TransitionEnrolmentRequestSchema,
  UpdateStudentRequestSchema,
  UpsertDimsRequestSchema,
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
  Req,
} from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";
import { StudentsService } from "./students.service.js";

function requirePrincipal(request: AuthenticatedRequest) {
  const principal = request.authPrincipal;
  if (!principal) {
    throw new BadRequestException("Missing authenticated principal.");
  }
  return { id: principal.id, role: principal.role };
}

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("students")
export class StudentsController {
  constructor(
    @Inject(StudentsService) private readonly service: StudentsService,
  ) {}

  @Get()
  @Roles("admin", "mentor")
  listStudents(@Req() request: AuthenticatedRequest) {
    return this.service.listStudents(requirePrincipal(request));
  }

  @Get(":id")
  @Roles("admin", "mentor")
  getStudentDetail(
    @Param("id", ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.getStudentDetail(id, requirePrincipal(request));
  }

  @Post()
  @Roles("admin")
  enrolStudent(@Body() body: unknown, @Req() request: AuthenticatedRequest) {
    const parsed = EnrolStudentRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.enrolStudent(parsed.data, requirePrincipal(request));
  }

  @Patch(":id")
  @Roles("admin")
  updateStudentProfile(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = UpdateStudentRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.updateStudentProfile(
      id,
      parsed.data,
      requirePrincipal(request),
    );
  }

  @Patch(":id/enrolments/:enrolmentId/reassign")
  @Roles("admin")
  reassignEnrolment(
    @Param("id", ParseUUIDPipe) id: string,
    @Param("enrolmentId", ParseUUIDPipe) enrolmentId: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = ReassignEnrolmentRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.reassignEnrolment(
      id,
      enrolmentId,
      parsed.data,
      requirePrincipal(request),
    );
  }

  @Post(":id/enrolments/:enrolmentId/transition")
  @Roles("admin")
  transitionEnrolmentStatus(
    @Param("id", ParseUUIDPipe) id: string,
    @Param("enrolmentId", ParseUUIDPipe) enrolmentId: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = TransitionEnrolmentRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.transitionEnrolmentStatus(
      id,
      enrolmentId,
      parsed.data,
      requirePrincipal(request),
    );
  }

  @Put(":id/enrolments/:enrolmentId/dims")
  @Roles("admin")
  upsertDims(
    @Param("id", ParseUUIDPipe) id: string,
    @Param("enrolmentId", ParseUUIDPipe) enrolmentId: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = UpsertDimsRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.upsertDims(
      id,
      enrolmentId,
      parsed.data,
      requirePrincipal(request),
    );
  }

  @Get(":id/enrolments/:enrolmentId/phase-management")
  @Roles("admin", "mentor")
  getPhaseManagement(
    @Param("id", ParseUUIDPipe) id: string,
    @Param("enrolmentId", ParseUUIDPipe) enrolmentId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.service.getPhaseManagement(
      id,
      enrolmentId,
      requirePrincipal(request),
    );
  }

  @Post(":id/enrolments/:enrolmentId/phase-action")
  @Roles("admin")
  performPhaseAction(
    @Param("id", ParseUUIDPipe) id: string,
    @Param("enrolmentId", ParseUUIDPipe) enrolmentId: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = PhaseResumeRevisitRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.performPhaseAction(
      id,
      enrolmentId,
      parsed.data,
      requirePrincipal(request),
    );
  }
}
