import type {
  AssessmentReviewDto,
  AssessmentsListResponse,
  Principal,
  ReviewAssessmentRequest,
  SubmitAssessmentRequest,
} from "@incepto/contracts";
import {
  assessmentReviews,
  cohorts,
  type Database,
  enrolments,
  notifications,
  programmes,
  students,
  users,
} from "@incepto/db";
import {
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, desc, eq, inArray } from "drizzle-orm";
import { AUTH_DATABASE } from "../auth/database.token.js";

@Injectable()
export class AssessmentsRepository {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  private async hasMentorAccessToEnrolment(
    mentorId: string,
    enrolmentId: string,
  ): Promise<boolean> {
    const [row] = await this.db
      .select({
        mentorId: enrolments.mentorId,
        cohortMentorId: cohorts.defaultMentorId,
      })
      .from(enrolments)
      .leftJoin(cohorts, eq(enrolments.cohortId, cohorts.id))
      .where(eq(enrolments.id, enrolmentId))
      .limit(1);

    return Boolean(
      row && (row.mentorId === mentorId || row.cohortMentorId === mentorId),
    );
  }

  async listReviews(
    principal: Pick<Principal, "id" | "role">,
    threshold?: "t1" | "t2",
  ): Promise<AssessmentsListResponse> {
    let allowedEnrolmentIds: string[] | null = null;
    if (principal.role === "mentor") {
      const mentorRows = await this.db
        .select({
          enrolmentId: enrolments.id,
          mentorId: enrolments.mentorId,
          cohortMentorId: cohorts.defaultMentorId,
        })
        .from(enrolments)
        .leftJoin(cohorts, eq(enrolments.cohortId, cohorts.id));

      allowedEnrolmentIds = mentorRows
        .filter(
          (r) =>
            r.mentorId === principal.id || r.cohortMentorId === principal.id,
        )
        .map((r) => r.enrolmentId);

      if (allowedEnrolmentIds.length === 0) {
        return { items: [], total: 0 };
      }
    }

    const conditions = [];
    if (threshold) {
      conditions.push(eq(assessmentReviews.threshold, threshold));
    }
    if (allowedEnrolmentIds !== null) {
      conditions.push(
        inArray(assessmentReviews.enrolmentId, allowedEnrolmentIds),
      );
    }

    const rows = await this.db
      .select({
        id: assessmentReviews.id,
        enrolmentId: assessmentReviews.enrolmentId,
        studentId: assessmentReviews.studentId,
        studentName: students.fullName,
        studentCode: students.studentCode,
        programmeName: programmes.name,
        threshold: assessmentReviews.threshold,
        status: assessmentReviews.status,
        score: assessmentReviews.score,
        submissionSummary: assessmentReviews.submissionSummary,
        submittedAt: assessmentReviews.submittedAt,
        reviewerId: assessmentReviews.reviewerId,
        reviewerNotes: assessmentReviews.reviewerNotes,
        reviewedAt: assessmentReviews.reviewedAt,
      })
      .from(assessmentReviews)
      .innerJoin(students, eq(assessmentReviews.studentId, students.id))
      .innerJoin(enrolments, eq(assessmentReviews.enrolmentId, enrolments.id))
      .innerJoin(programmes, eq(enrolments.programmeId, programmes.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(assessmentReviews.submittedAt));

    const reviewerIds = Array.from(
      new Set(
        rows.map((r) => r.reviewerId).filter((v): v is string => Boolean(v)),
      ),
    );
    const reviewerMap = new Map<string, string>();
    if (reviewerIds.length > 0) {
      const uRows = await this.db
        .select({ id: users.id, name: users.name })
        .from(users)
        .where(inArray(users.id, reviewerIds));
      for (const u of uRows) {
        reviewerMap.set(u.id, u.name);
      }
    }

    const items: AssessmentReviewDto[] = rows.map((row) => ({
      id: row.id,
      enrolmentId: row.enrolmentId,
      studentId: row.studentId,
      studentName: row.studentName,
      studentCode: row.studentCode,
      programmeName: row.programmeName,
      threshold: row.threshold,
      status: row.status,
      score: row.score,
      submissionSummary: row.submissionSummary,
      submittedAt: row.submittedAt.toISOString(),
      reviewerId: row.reviewerId,
      reviewerName: row.reviewerId
        ? (reviewerMap.get(row.reviewerId) ?? null)
        : null,
      reviewerNotes: row.reviewerNotes,
      reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
    }));

    return { items, total: items.length };
  }

  async submitAssessment(
    input: SubmitAssessmentRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<AssessmentReviewDto> {
    const [enrolment] = await this.db
      .select({ id: enrolments.id, studentId: enrolments.studentId })
      .from(enrolments)
      .where(eq(enrolments.id, input.enrolmentId))
      .limit(1);

    if (!enrolment) {
      throw new NotFoundException(`Enrolment ${input.enrolmentId} not found.`);
    }

    if (actor.role === "mentor") {
      const allowed = await this.hasMentorAccessToEnrolment(
        actor.id,
        input.enrolmentId,
      );
      if (!allowed) {
        throw new ForbiddenException(
          "You do not have permission to submit assessments for this student.",
        );
      }
    }

    const now = new Date();
    const [existing] = await this.db
      .select({ id: assessmentReviews.id })
      .from(assessmentReviews)
      .where(
        and(
          eq(assessmentReviews.enrolmentId, input.enrolmentId),
          eq(assessmentReviews.threshold, input.threshold),
        ),
      )
      .limit(1);

    let reviewId: string;
    if (existing) {
      await this.db
        .update(assessmentReviews)
        .set({
          status: "pending",
          submissionSummary: input.submissionSummary,
          submittedBy: actor.id,
          submittedAt: now,
          updatedAt: now,
        })
        .where(eq(assessmentReviews.id, existing.id));
      reviewId = existing.id;
    } else {
      const [inserted] = await this.db
        .insert(assessmentReviews)
        .values({
          enrolmentId: input.enrolmentId,
          studentId: enrolment.studentId,
          threshold: input.threshold,
          status: "pending",
          submissionSummary: input.submissionSummary,
          submittedBy: actor.id,
          submittedAt: now,
        })
        .returning({ id: assessmentReviews.id });
      if (!inserted) {
        throw new Error("Failed to insert assessment review.");
      }
      reviewId = inserted.id;
    }

    const list = await this.listReviews({ id: actor.id, role: "admin" });
    const dto = list.items.find((i) => i.id === reviewId);
    if (!dto) {
      throw new NotFoundException(`Assessment ${reviewId} not found.`);
    }
    return dto;
  }

  async reviewAssessment(
    id: string,
    input: ReviewAssessmentRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<AssessmentReviewDto> {
    const [existing] = await this.db
      .select({
        id: assessmentReviews.id,
        studentId: assessmentReviews.studentId,
        threshold: assessmentReviews.threshold,
      })
      .from(assessmentReviews)
      .where(eq(assessmentReviews.id, id))
      .limit(1);

    if (!existing) {
      throw new NotFoundException(`Assessment review ${id} not found.`);
    }

    const now = new Date();
    await this.db
      .update(assessmentReviews)
      .set({
        status: input.status,
        score: input.score ?? null,
        reviewerId: actor.id,
        reviewerNotes: input.reviewerNotes,
        reviewedAt: now,
        updatedAt: now,
      })
      .where(eq(assessmentReviews.id, id));

    const [stu] = await this.db
      .select({ userId: students.userId })
      .from(students)
      .where(eq(students.id, existing.studentId))
      .limit(1);

    await this.db.insert(notifications).values({
      studentId: existing.studentId,
      userId: stu?.userId ?? null,
      adminOnly: false,
      type: "phase_complete",
      title: `${existing.threshold.toUpperCase()} Assessment: ${input.status.replace("_", " ")}`,
      body: input.reviewerNotes,
      actionUrl: "/scholars",
    });

    const list = await this.listReviews(actor);
    const dto = list.items.find((i) => i.id === id);
    if (!dto) {
      throw new NotFoundException(`Assessment ${id} not found.`);
    }
    return dto;
  }
}
