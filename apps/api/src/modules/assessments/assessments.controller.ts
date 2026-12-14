import {
  AssessmentThresholdSchema,
  ReviewAssessmentRequestSchema,
  SubmitAssessmentRequestSchema,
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
  Query,
  Req,
} from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { AuthenticatedRequest } from "../auth/auth.types.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";
import { AssessmentsService } from "./assessments.service.js";

function requirePrincipal(request: AuthenticatedRequest) {
  const principal = request.authPrincipal;
  if (!principal) {
    throw new BadRequestException("Missing authenticated principal.");
  }
  return { id: principal.id, role: principal.role };
}

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("assessments")
export class AssessmentsController {
  constructor(
    @Inject(AssessmentsService) private readonly service: AssessmentsService,
  ) {}

  @Get()
  @Roles("admin", "mentor")
  listReviews(
    @Req() request: AuthenticatedRequest,
    @Query("threshold") threshold?: string,
  ) {
    const parsedThreshold = threshold
      ? AssessmentThresholdSchema.safeParse(threshold)
      : undefined;
    if (parsedThreshold && !parsedThreshold.success) {
      throw new BadRequestException("Invalid threshold filter.");
    }
    return this.service.listReviews(
      requirePrincipal(request),
      parsedThreshold?.data,
    );
  }

  @Post()
  @Roles("admin", "mentor")
  submitAssessment(
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = SubmitAssessmentRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.submitAssessment(
      parsed.data,
      requirePrincipal(request),
    );
  }

  @Post(":id/review")
  @Roles("admin")
  reviewAssessment(
    @Param("id", ParseUUIDPipe) id: string,
    @Body() body: unknown,
    @Req() request: AuthenticatedRequest,
  ) {
    const parsed = ReviewAssessmentRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }
    return this.service.reviewAssessment(
      id,
      parsed.data,
      requirePrincipal(request),
    );
  }
}
