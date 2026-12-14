import type {
  AssessmentReviewDto,
  AssessmentsListResponse,
  Principal,
  ReviewAssessmentRequest,
  SubmitAssessmentRequest,
} from "@incepto/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { AuditService } from "../auth/audit/audit.service.js";
import { AssessmentsRepository } from "./assessments.repository.js";

@Injectable()
export class AssessmentsService {
  constructor(
    @Inject(AssessmentsRepository)
    private readonly repository: AssessmentsRepository,
    @Inject(AuditService)
    private readonly audit: AuditService,
  ) {}

  listReviews(
    principal: Pick<Principal, "id" | "role">,
    threshold?: "t1" | "t2",
  ): Promise<AssessmentsListResponse> {
    return this.repository.listReviews(principal, threshold);
  }

  async submitAssessment(
    input: SubmitAssessmentRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<AssessmentReviewDto> {
    const created = await this.repository.submitAssessment(input, actor);
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "assessment.submitted",
      targetType: "assessment_review",
      targetId: created.id,
      metadata: {
        enrolmentId: input.enrolmentId,
        threshold: input.threshold,
      },
    });
    return created;
  }

  async reviewAssessment(
    id: string,
    input: ReviewAssessmentRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<AssessmentReviewDto> {
    const reviewed = await this.repository.reviewAssessment(id, input, actor);
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "assessment.reviewed",
      targetType: "assessment_review",
      targetId: id,
      metadata: {
        status: input.status,
        score: input.score ?? null,
      },
    });
    return reviewed;
  }
}
