import {
  type ApplicationDetailResponse,
  type ApplicationDto,
  type CreateApplicationRequest,
  canTransitionApplicationStatus,
  type EnrolStudentResponse,
  type Principal,
  type TransitionApplicationRequest,
} from "@incepto/contracts";
import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { AuditService } from "../auth/audit/audit.service.js";
import { StudentsService } from "../students/students.service.js";
import { AdmissionsRepository } from "./admissions.repository.js";

@Injectable()
export class AdmissionsService {
  constructor(
    @Inject(AdmissionsRepository)
    private readonly repository: AdmissionsRepository,
    @Inject(StudentsService) private readonly studentsService: StudentsService,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  listApplications(): Promise<{ applications: ApplicationDto[] }> {
    return this.repository.listApplications();
  }

  getApplicationDetail(id: string): Promise<ApplicationDetailResponse> {
    return this.repository.getApplicationDetail(id);
  }

  async createApplication(
    input: CreateApplicationRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<{ id: string }> {
    const result = await this.repository.createApplication(input, actor);
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "application.created",
      targetType: "application",
      targetId: result.id,
      metadata: {
        programmeId: input.programmeId,
        source: input.source,
      },
    });
    return result;
  }

  async transitionApplication(
    id: string,
    input: TransitionApplicationRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<{
    ok: true;
    enrolment?: EnrolStudentResponse;
  }> {
    const app = await this.repository.findForTransition(id);
    if (!canTransitionApplicationStatus(app.status, input.toStatus)) {
      throw new BadRequestException(
        `Invalid stage transition from '${app.status}' to '${input.toStatus}'.`,
      );
    }

    let enrolment: EnrolStudentResponse | undefined;
    if (input.toStatus === "enrolled") {
      enrolment = await this.studentsService.enrolStudent(
        {
          fullName: app.fullName,
          email: app.email,
          phone: app.phone,
          source: app.source,
          notes: app.notes,
          programmeId: app.programmeId,
          cohortId: input.cohortId ?? null,
          mentorId: input.mentorId ?? null,
          paymentPlan: input.paymentPlan ?? "full",
          applicationId: app.id,
        },
        actor,
      );
    }

    await this.repository.applyTransition(id, app.status, input, actor);

    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "application.status.transitioned",
      targetType: "application",
      targetId: id,
      metadata: {
        fromStatus: app.status,
        toStatus: input.toStatus,
        enrolledStudentId: enrolment?.studentId ?? null,
      },
    });

    return enrolment ? { ok: true, enrolment } : { ok: true };
  }
}
