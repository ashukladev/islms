import type {
  EnrolStudentRequest,
  EnrolStudentResponse,
  Principal,
  ReassignEnrolmentRequest,
  StudentDetailResponse,
  StudentSummaryDto,
  TransitionEnrolmentRequest,
  UpdateStudentRequest,
  UpsertDimsRequest,
} from "@incepto/contracts";
import { Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import { AuditService } from "../auth/audit/audit.service.js";
import { PgBossService } from "../pg-boss/pg-boss.service.js";
import { StudentsRepository } from "./students.repository.js";

@Injectable()
export class StudentsService implements OnModuleInit {
  constructor(
    @Inject(StudentsRepository) private readonly repository: StudentsRepository,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(PgBossService) private readonly pgBoss: PgBossService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.pgBoss.registerCron("auto_archive", "0 2 * * *", async () => {
      await this.autoArchiveWithdrawnEnrolments();
    });
  }

  listStudents(
    principal: Pick<Principal, "id" | "role">,
  ): Promise<{ students: StudentSummaryDto[] }> {
    return this.repository.listStudents(principal);
  }

  getStudentDetail(
    studentId: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<StudentDetailResponse> {
    return this.repository.getStudentDetail(studentId, principal);
  }

  async enrolStudent(
    input: EnrolStudentRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<EnrolStudentResponse> {
    const result = await this.repository.enrolStudent(input, actor);
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "student.enrolled",
      targetType: "student",
      targetId: result.studentId,
      metadata: {
        studentCode: result.studentCode,
        enrolmentId: result.enrolmentId,
        programmeId: input.programmeId,
        paymentPlan: input.paymentPlan,
        mentorLoadWarning: result.mentorLoadWarning,
      },
    });
    return result;
  }

  async updateStudentProfile(
    studentId: string,
    input: UpdateStudentRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<{ ok: true }> {
    await this.repository.updateStudentProfile(studentId, input);
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "student.profile.updated",
      targetType: "student",
      targetId: studentId,
      metadata: {
        updatedName: input.fullName !== undefined,
        updatedPhone: input.phone !== undefined,
        updatedNotes: input.notes !== undefined,
      },
    });
    return { ok: true };
  }

  async reassignEnrolment(
    studentId: string,
    enrolmentId: string,
    input: ReassignEnrolmentRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<{ ok: true }> {
    await this.repository.reassignEnrolment(
      studentId,
      enrolmentId,
      input,
      actor,
    );
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "enrolment.reassigned",
      targetType: "enrolment",
      targetId: enrolmentId,
      metadata: {
        studentId,
        cohortId: input.cohortId ?? null,
        mentorId: input.mentorId ?? null,
        programmeId: input.programmeId ?? null,
      },
    });
    return { ok: true };
  }

  async transitionEnrolmentStatus(
    studentId: string,
    enrolmentId: string,
    input: TransitionEnrolmentRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<{ ok: true }> {
    const result = await this.repository.transitionEnrolmentStatus(
      studentId,
      enrolmentId,
      input,
      actor,
    );
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "enrolment.status.transitioned",
      targetType: "enrolment",
      targetId: enrolmentId,
      metadata: {
        studentId,
        fromStatus: result.fromStatus,
        toStatus: result.toStatus,
      },
    });
    return { ok: true };
  }

  async upsertDims(
    studentId: string,
    enrolmentId: string,
    input: UpsertDimsRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<{ dimsId: string }> {
    const result = await this.repository.upsertDims(
      studentId,
      enrolmentId,
      input,
      actor,
    );
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "student.dims.updated",
      targetType: "enrolment",
      targetId: enrolmentId,
      metadata: {
        studentId,
        dimsId: result.dimsId,
      },
    });
    return result;
  }

  async autoArchiveWithdrawnEnrolments(now = new Date()): Promise<number> {
    const count = await this.repository.autoArchiveWithdrawnEnrolments(now);
    if (count > 0) {
      await this.audit.record({
        action: "enrolment.auto_archived",
        targetType: "enrolment",
        metadata: { archivedCount: count },
      });
    }
    return count;
  }
}
