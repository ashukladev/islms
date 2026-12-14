import { randomBytes, randomUUID } from "node:crypto";
import type {
  EnrolmentStatus,
  EnrolStudentRequest,
  EnrolStudentResponse,
  PaymentPlan,
  PhaseManagementResponse,
  PhaseResumeRevisitRequest,
  Principal,
  ReassignEnrolmentRequest,
  StudentDetailResponse,
  StudentSummaryDto,
  TransitionEnrolmentRequest,
  UpdateStudentRequest,
  UpsertDimsRequest,
} from "@incepto/contracts";
import {
  accounts,
  cohorts,
  type Database,
  dimsResponses,
  enrolmentEvents,
  enrolments,
  notifications,
  paymentRecords,
  phaseAssignments,
  phaseAuditLog,
  phases,
  programmes,
  students,
  users,
} from "@incepto/db";
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { hashPassword } from "better-auth/crypto";
import { and, asc, desc, eq, inArray, lte, sql } from "drizzle-orm";
import { AUTH_DATABASE } from "../auth/database.token.js";

function addDaysIsoDate(base: Date, days: number): string {
  const copy = new Date(base.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy.toISOString().slice(0, 10);
}

function buildInstalments(
  feeInr: number,
  plan: PaymentPlan,
  now: Date,
): Array<{ instalmentNo: number; amountDue: number; dueDate: string }> {
  if (plan === "full") {
    return [
      {
        instalmentNo: 1,
        amountDue: feeInr,
        dueDate: addDaysIsoDate(now, 0),
      },
    ];
  }
  if (plan === "50-50") {
    const first = Math.ceil(feeInr / 2);
    const second = feeInr - first;
    return [
      { instalmentNo: 1, amountDue: first, dueDate: addDaysIsoDate(now, 0) },
      { instalmentNo: 2, amountDue: second, dueDate: addDaysIsoDate(now, 60) },
    ];
  }
  const base = Math.floor(feeInr / 3);
  const remainder = feeInr - base * 3;
  return [
    {
      instalmentNo: 1,
      amountDue: base + remainder,
      dueDate: addDaysIsoDate(now, 0),
    },
    { instalmentNo: 2, amountDue: base, dueDate: addDaysIsoDate(now, 30) },
    { instalmentNo: 3, amountDue: base, dueDate: addDaysIsoDate(now, 60) },
  ];
}

@Injectable()
export class StudentsRepository {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  async listStudents(principal: Pick<Principal, "id" | "role">): Promise<{
    students: StudentSummaryDto[];
  }> {
    const studentRows = await this.db
      .select()
      .from(students)
      .orderBy(desc(students.createdAt));

    if (studentRows.length === 0) {
      return { students: [] };
    }

    const enrolmentRows = await this.db
      .select({
        id: enrolments.id,
        studentId: enrolments.studentId,
        programmeId: enrolments.programmeId,
        programmeName: programmes.name,
        programmeType: enrolments.programmeType,
        dbaTier: enrolments.dbaTier,
        cohortId: enrolments.cohortId,
        cohortName: cohorts.name,
        mentorId: enrolments.mentorId,
        mentorName: users.name,
        status: enrolments.status,
        enrolledAt: enrolments.enrolledAt,
      })
      .from(enrolments)
      .innerJoin(programmes, eq(enrolments.programmeId, programmes.id))
      .leftJoin(cohorts, eq(enrolments.cohortId, cohorts.id))
      .leftJoin(users, eq(enrolments.mentorId, users.id))
      .orderBy(desc(enrolments.enrolledAt));

    const assignmentRows = await this.db
      .select({
        enrolmentId: phaseAssignments.enrolmentId,
        status: phaseAssignments.status,
        phaseNo: phases.phaseNo,
        blockCode: phases.blockCode,
        label: phases.label,
      })
      .from(phaseAssignments)
      .innerJoin(phases, eq(phaseAssignments.phaseId, phases.id))
      .orderBy(asc(phases.phaseNo));

    const assignmentsByEnrolment = new Map<
      string,
      Array<(typeof assignmentRows)[number]>
    >();
    for (const row of assignmentRows) {
      const list = assignmentsByEnrolment.get(row.enrolmentId) ?? [];
      list.push(row);
      assignmentsByEnrolment.set(row.enrolmentId, list);
    }

    const latestEnrolmentByStudent = new Map<
      string,
      (typeof enrolmentRows)[number]
    >();
    for (const row of enrolmentRows) {
      if (principal.role === "mentor" && row.mentorId !== principal.id) {
        continue;
      }
      if (!latestEnrolmentByStudent.has(row.studentId)) {
        latestEnrolmentByStudent.set(row.studentId, row);
      }
    }

    const result: StudentSummaryDto[] = [];
    for (const student of studentRows) {
      const enrolment = latestEnrolmentByStudent.get(student.id);
      if (principal.role === "mentor" && !enrolment) {
        continue;
      }

      const phasesForEnrolment = enrolment
        ? (assignmentsByEnrolment.get(enrolment.id) ?? [])
        : [];
      const completedCount = phasesForEnrolment.filter(
        (p) => p.status === "completed",
      ).length;
      const progressPct =
        phasesForEnrolment.length > 0
          ? Math.round((completedCount / phasesForEnrolment.length) * 100)
          : 0;
      const currentPhase =
        phasesForEnrolment.find((p) => p.status === "in_progress") ??
        phasesForEnrolment[0] ??
        null;

      result.push({
        id: student.id,
        studentCode: student.studentCode,
        userId: student.userId,
        fullName: student.fullName,
        email: student.email,
        phone: student.phone,
        source: student.source,
        activeEnrolmentId: enrolment?.id ?? null,
        programmeId: enrolment?.programmeId ?? null,
        programmeName: enrolment?.programmeName ?? null,
        programmeType: enrolment?.programmeType ?? null,
        dbaTier: enrolment?.dbaTier ?? null,
        cohortId: enrolment?.cohortId ?? null,
        cohortName: enrolment?.cohortName ?? null,
        mentorId: enrolment?.mentorId ?? null,
        mentorName: enrolment?.mentorName ?? null,
        enrolmentStatus: enrolment?.status ?? null,
        currentBlockCode: currentPhase?.blockCode ?? null,
        currentPhaseLabel: currentPhase?.label ?? null,
        progressPct,
        enrolledAt: enrolment?.enrolledAt.toISOString() ?? null,
        createdAt: student.createdAt.toISOString(),
      });
    }

    return { students: result };
  }

  async getStudentDetail(
    studentId: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<StudentDetailResponse> {
    const [student] = await this.db
      .select()
      .from(students)
      .where(eq(students.id, studentId))
      .limit(1);

    if (!student) {
      throw new NotFoundException("Student not found.");
    }

    const enrolmentRows = await this.db
      .select({
        id: enrolments.id,
        studentId: enrolments.studentId,
        programmeId: enrolments.programmeId,
        programmeName: programmes.name,
        programmeSlug: programmes.slug,
        programmeType: enrolments.programmeType,
        dbaTier: enrolments.dbaTier,
        cohortId: enrolments.cohortId,
        cohortName: cohorts.name,
        applicationId: enrolments.applicationId,
        mentorId: enrolments.mentorId,
        mentorName: users.name,
        paymentPlan: enrolments.paymentPlan,
        status: enrolments.status,
        enrolledAt: enrolments.enrolledAt,
        withdrawnAt: enrolments.withdrawnAt,
        archivedAt: enrolments.archivedAt,
      })
      .from(enrolments)
      .innerJoin(programmes, eq(enrolments.programmeId, programmes.id))
      .leftJoin(cohorts, eq(enrolments.cohortId, cohorts.id))
      .leftJoin(users, eq(enrolments.mentorId, users.id))
      .where(eq(enrolments.studentId, studentId))
      .orderBy(desc(enrolments.enrolledAt));

    if (
      principal.role === "mentor" &&
      !enrolmentRows.some((e) => e.mentorId === principal.id)
    ) {
      throw new ForbiddenException(
        "Mentors may only view students assigned to them.",
      );
    }

    const enrolmentIds = enrolmentRows.map((e) => e.id);
    if (enrolmentIds.length === 0) {
      return {
        student: {
          id: student.id,
          studentCode: student.studentCode,
          userId: student.userId,
          fullName: student.fullName,
          email: student.email,
          phone: student.phone,
          source: student.source,
          notes: student.notes,
          createdAt: student.createdAt.toISOString(),
          updatedAt: student.updatedAt.toISOString(),
        },
        enrolments: [],
      };
    }

    const [assignments, dimsList, events, payments] = await Promise.all([
      this.db
        .select({
          id: phaseAssignments.id,
          enrolmentId: phaseAssignments.enrolmentId,
          phaseId: phaseAssignments.phaseId,
          phaseNo: phases.phaseNo,
          blockCode: phases.blockCode,
          label: phases.label,
          programmeType: phases.programmeType,
          coverageLevel: phases.coverageLevel,
          status: phaseAssignments.status,
          startedAt: phaseAssignments.startedAt,
          completedAt: phaseAssignments.completedAt,
          resumedAt: phaseAssignments.resumedAt,
          resumeReason: phaseAssignments.resumeReason,
        })
        .from(phaseAssignments)
        .innerJoin(phases, eq(phaseAssignments.phaseId, phases.id))
        .where(inArray(phaseAssignments.enrolmentId, enrolmentIds))
        .orderBy(asc(phases.phaseNo)),
      this.db
        .select()
        .from(dimsResponses)
        .where(inArray(dimsResponses.enrolmentId, enrolmentIds))
        .orderBy(desc(dimsResponses.assessedAt)),
      this.db
        .select()
        .from(enrolmentEvents)
        .where(inArray(enrolmentEvents.enrolmentId, enrolmentIds))
        .orderBy(desc(enrolmentEvents.createdAt)),
      this.db
        .select()
        .from(paymentRecords)
        .where(inArray(paymentRecords.enrolmentId, enrolmentIds))
        .orderBy(asc(paymentRecords.instalmentNo)),
    ]);

    return {
      student: {
        id: student.id,
        studentCode: student.studentCode,
        userId: student.userId,
        fullName: student.fullName,
        email: student.email,
        phone: student.phone,
        source: student.source,
        notes: student.notes,
        createdAt: student.createdAt.toISOString(),
        updatedAt: student.updatedAt.toISOString(),
      },
      enrolments: enrolmentRows.map((enrolment) => {
        const latestDims =
          dimsList.find((d) => d.enrolmentId === enrolment.id) ?? null;
        return {
          id: enrolment.id,
          studentId: enrolment.studentId,
          programmeId: enrolment.programmeId,
          programmeName: enrolment.programmeName,
          programmeSlug: enrolment.programmeSlug,
          programmeType: enrolment.programmeType,
          dbaTier: enrolment.dbaTier,
          cohortId: enrolment.cohortId,
          cohortName: enrolment.cohortName,
          applicationId: enrolment.applicationId,
          mentorId: enrolment.mentorId,
          mentorName: enrolment.mentorName,
          paymentPlan: enrolment.paymentPlan,
          status: enrolment.status,
          enrolledAt: enrolment.enrolledAt.toISOString(),
          withdrawnAt: enrolment.withdrawnAt?.toISOString() ?? null,
          archivedAt: enrolment.archivedAt?.toISOString() ?? null,
          phaseAssignments: assignments
            .filter((a) => a.enrolmentId === enrolment.id)
            .map((a) => ({
              id: a.id,
              enrolmentId: a.enrolmentId,
              phaseId: a.phaseId,
              phaseNo: a.phaseNo,
              blockCode: a.blockCode,
              label: a.label,
              programmeType: a.programmeType,
              coverageLevel: a.coverageLevel,
              status: a.status,
              startedAt: a.startedAt?.toISOString() ?? null,
              completedAt: a.completedAt?.toISOString() ?? null,
              resumedAt: a.resumedAt?.toISOString() ?? null,
              resumeReason: a.resumeReason,
            })),
          dims: latestDims
            ? {
                id: latestDims.id,
                enrolmentId: latestDims.enrolmentId,
                designScore: latestDims.designScore,
                inquiryScore: latestDims.inquiryScore,
                methodologyScore: latestDims.methodologyScore,
                scholarlyWritingScore: latestDims.scholarlyWritingScore,
                synthesisScore: latestDims.synthesisScore,
                notes: latestDims.notes,
                assessedBy: latestDims.assessedBy,
                assessedAt: latestDims.assessedAt.toISOString(),
              }
            : null,
          events: events
            .filter((e) => e.enrolmentId === enrolment.id)
            .map((e) => ({
              id: e.id,
              enrolmentId: e.enrolmentId,
              eventType: e.eventType,
              payload: (e.payload ?? {}) as Record<string, unknown>,
              actorId: e.actorId,
              createdAt: e.createdAt.toISOString(),
            })),
          payments: payments
            .filter((p) => p.enrolmentId === enrolment.id)
            .map((p) => ({
              id: p.id,
              enrolmentId: p.enrolmentId,
              instalmentNo: p.instalmentNo,
              amountDue: p.amountDue,
              amountPaid: p.amountPaid,
              currency: p.currency,
              dueDate: p.dueDate,
              paidAt: p.paidAt?.toISOString() ?? null,
              status: p.status,
              paymentMode: p.paymentMode,
              invoiceNo: p.invoiceNo,
              notes: p.notes,
            })),
        };
      }),
    };
  }

  async enrolStudent(
    input: EnrolStudentRequest,
    actor: Pick<Principal, "id">,
  ): Promise<EnrolStudentResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const now = new Date();
    const randomPass = randomBytes(24).toString("base64url");
    const hashedPassword = await hashPassword(randomPass);

    return this.db.transaction(async (tx) => {
      const [programme] = await tx
        .select()
        .from(programmes)
        .where(eq(programmes.id, input.programmeId))
        .limit(1);
      if (!programme) {
        throw new NotFoundException("Programme not found.");
      }

      if (input.cohortId) {
        const [cohort] = await tx
          .select({ id: cohorts.id })
          .from(cohorts)
          .where(eq(cohorts.id, input.cohortId))
          .limit(1);
        if (!cohort) {
          throw new NotFoundException("Cohort not found.");
        }
      }

      if (input.mentorId) {
        const [mentor] = await tx
          .select({ id: users.id, role: users.role })
          .from(users)
          .where(eq(users.id, input.mentorId))
          .limit(1);
        if (!mentor || (mentor.role !== "mentor" && mentor.role !== "admin")) {
          throw new BadRequestException("Invalid mentor selected.");
        }
      }

      let [existingUser] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

      if (!existingUser) {
        const newUserId = randomUUID();
        const [createdUser] = await tx
          .insert(users)
          .values({
            id: newUserId,
            name: input.fullName.trim(),
            email: normalizedEmail,
            emailVerified: true,
            role: "student",
          })
          .returning({ id: users.id });
        if (!createdUser) {
          throw new BadRequestException("Failed to create student user.");
        }
        await tx.insert(accounts).values({
          id: randomUUID(),
          accountId: newUserId,
          providerId: "credential",
          userId: newUserId,
          password: hashedPassword,
        });
        existingUser = createdUser;
      }

      let [student] = await tx
        .select()
        .from(students)
        .where(eq(students.email, normalizedEmail))
        .limit(1);

      if (!student) {
        const year = now.getUTCFullYear();
        const prefix = `ISC-${year}-`;
        const [latest] = await tx
          .select({ studentCode: students.studentCode })
          .from(students)
          .where(sql`${students.studentCode} like ${`${prefix}%`}`)
          .orderBy(desc(students.studentCode))
          .limit(1);

        const nextSeq = latest
          ? Number.parseInt(latest.studentCode.replace(prefix, ""), 10) + 1
          : 1;
        const studentCode = `${prefix}${String(nextSeq).padStart(4, "0")}`;

        const [createdStudent] = await tx
          .insert(students)
          .values({
            studentCode,
            userId: existingUser.id,
            fullName: input.fullName.trim(),
            email: normalizedEmail,
            phone: input.phone ?? null,
            source: input.source,
            notes: input.notes ?? null,
          })
          .returning();
        if (!createdStudent) {
          throw new BadRequestException("Failed to create student record.");
        }
        student = createdStudent;
      } else {
        const [duplicateEnrolment] = await tx
          .select({ id: enrolments.id })
          .from(enrolments)
          .where(
            and(
              eq(enrolments.studentId, student.id),
              eq(enrolments.programmeId, programme.id),
              inArray(enrolments.status, ["active", "deferred", "reactivated"]),
            ),
          )
          .limit(1);
        if (duplicateEnrolment) {
          throw new ConflictException(
            "Student already has an active enrolment in this programme.",
          );
        }
      }

      const [enrolment] = await tx
        .insert(enrolments)
        .values({
          studentId: student.id,
          programmeId: programme.id,
          cohortId: input.cohortId ?? null,
          applicationId: input.applicationId ?? null,
          programmeType: programme.programmeType,
          dbaTier: programme.dbaTier,
          mentorId: input.mentorId ?? null,
          paymentPlan: input.paymentPlan,
          status: "active",
          enrolledAt: now,
        })
        .returning();

      if (!enrolment) {
        throw new BadRequestException("Failed to create enrolment.");
      }

      const programmePhases = await tx
        .select()
        .from(phases)
        .where(eq(phases.programmeId, programme.id))
        .orderBy(asc(phases.phaseNo));

      if (programmePhases.length > 0) {
        const insertedAssignments = await tx
          .insert(phaseAssignments)
          .values(
            programmePhases.map((phase, index) => ({
              enrolmentId: enrolment.id,
              studentId: student.id,
              phaseId: phase.id,
              status:
                index === 0 ? ("in_progress" as const) : ("locked" as const),
              startedAt: index === 0 ? now : null,
            })),
          )
          .returning();

        const firstAssignment = insertedAssignments[0];
        if (firstAssignment) {
          await tx.insert(phaseAuditLog).values({
            phaseAssignmentId: firstAssignment.id,
            studentId: student.id,
            action: "initial_unlock",
            fromStatus: null,
            toStatus: "in_progress",
            reason: "Initial phase unlocked upon §30A enrolment",
            actorId: actor.id,
          });
        }
      }

      const instalments = buildInstalments(
        programme.feeInr,
        input.paymentPlan,
        now,
      );
      await tx.insert(paymentRecords).values(
        instalments.map((item) => ({
          enrolmentId: enrolment.id,
          studentId: student.id,
          instalmentNo: item.instalmentNo,
          amountDue: item.amountDue,
          amountPaid: 0,
          currency: "INR",
          dueDate: item.dueDate,
          status: "pending" as const,
          recordedBy: actor.id,
        })),
      );

      await tx.insert(notifications).values({
        studentId: student.id,
        userId: existingUser.id,
        adminOnly: false,
        type: "welcome",
        title: "Welcome to Incepto Scholars",
        body: `Your enrolment in ${programme.name} (${student.studentCode}) is now active.`,
        actionUrl: "/scholars",
      });

      await tx.insert(enrolmentEvents).values({
        enrolmentId: enrolment.id,
        eventType: "enrolled",
        payload: {
          programmeId: programme.id,
          cohortId: input.cohortId ?? null,
          mentorId: input.mentorId ?? null,
          paymentPlan: input.paymentPlan,
          applicationId: input.applicationId ?? null,
        },
        actorId: actor.id,
      });

      let mentorActiveCount = 0;
      if (input.mentorId) {
        const [countRow] = await tx
          .select({ count: sql<number>`count(*)::int` })
          .from(enrolments)
          .where(
            and(
              eq(enrolments.mentorId, input.mentorId),
              inArray(enrolments.status, ["active", "reactivated"]),
            ),
          );
        mentorActiveCount = countRow?.count ?? 0;
      }

      return {
        studentId: student.id,
        studentCode: student.studentCode,
        enrolmentId: enrolment.id,
        userId: existingUser.id,
        mentorActiveCount,
        mentorLoadWarning: mentorActiveCount >= 8,
      };
    });
  }

  async updateStudentProfile(
    studentId: string,
    input: UpdateStudentRequest,
  ): Promise<void> {
    const [existing] = await this.db
      .select({ id: students.id })
      .from(students)
      .where(eq(students.id, studentId))
      .limit(1);
    if (!existing) {
      throw new NotFoundException("Student not found.");
    }

    const updates: Partial<typeof students.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (input.fullName !== undefined) {
      updates.fullName = input.fullName.trim();
    }
    if (input.phone !== undefined) {
      updates.phone = input.phone;
    }
    if (input.notes !== undefined) {
      updates.notes = input.notes;
    }

    await this.db
      .update(students)
      .set(updates)
      .where(eq(students.id, studentId));
  }

  async reassignEnrolment(
    studentId: string,
    enrolmentId: string,
    input: ReassignEnrolmentRequest,
    actor: Pick<Principal, "id">,
  ): Promise<void> {
    await this.db.transaction(async (tx) => {
      const [enrolment] = await tx
        .select()
        .from(enrolments)
        .where(
          and(
            eq(enrolments.id, enrolmentId),
            eq(enrolments.studentId, studentId),
          ),
        )
        .limit(1);
      if (!enrolment) {
        throw new NotFoundException("Enrolment not found.");
      }

      const updates: Partial<typeof enrolments.$inferInsert> = {
        updatedAt: new Date(),
      };
      if (input.cohortId !== undefined) {
        updates.cohortId = input.cohortId;
      }
      if (input.mentorId !== undefined) {
        updates.mentorId = input.mentorId;
      }
      if (input.programmeId !== undefined) {
        const [prog] = await tx
          .select()
          .from(programmes)
          .where(eq(programmes.id, input.programmeId))
          .limit(1);
        if (!prog) {
          throw new NotFoundException("Target programme not found.");
        }
        updates.programmeId = prog.id;
        updates.programmeType = prog.programmeType;
        updates.dbaTier = prog.dbaTier;
      }

      await tx
        .update(enrolments)
        .set(updates)
        .where(eq(enrolments.id, enrolmentId));

      await tx.insert(enrolmentEvents).values({
        enrolmentId,
        eventType: "reassigned",
        payload: {
          cohortId: input.cohortId ?? enrolment.cohortId,
          mentorId: input.mentorId ?? enrolment.mentorId,
          programmeId: input.programmeId ?? enrolment.programmeId,
          reason: input.reason ?? null,
        },
        actorId: actor.id,
      });
    });
  }

  async transitionEnrolmentStatus(
    studentId: string,
    enrolmentId: string,
    input: TransitionEnrolmentRequest,
    actor: Pick<Principal, "id">,
  ): Promise<{ fromStatus: EnrolmentStatus; toStatus: EnrolmentStatus }> {
    return this.db.transaction(async (tx) => {
      const [enrolment] = await tx
        .select()
        .from(enrolments)
        .where(
          and(
            eq(enrolments.id, enrolmentId),
            eq(enrolments.studentId, studentId),
          ),
        )
        .limit(1);
      if (!enrolment) {
        throw new NotFoundException("Enrolment not found.");
      }

      const now = new Date();
      const updates: Partial<typeof enrolments.$inferInsert> = {
        status: input.status,
        updatedAt: now,
      };
      if (input.status === "withdrawn") {
        updates.withdrawnAt = now;
      } else if (input.status === "archived") {
        updates.archivedAt = now;
      } else if (input.status === "reactivated" || input.status === "active") {
        updates.withdrawnAt = null;
        updates.archivedAt = null;
      }

      await tx
        .update(enrolments)
        .set(updates)
        .where(eq(enrolments.id, enrolmentId));

      await tx.insert(enrolmentEvents).values({
        enrolmentId,
        eventType: "status_changed",
        payload: {
          fromStatus: enrolment.status,
          toStatus: input.status,
          reason: input.reason ?? null,
        },
        actorId: actor.id,
      });

      if (input.status === "completed") {
        const [student] = await tx
          .select({ userId: students.userId })
          .from(students)
          .where(eq(students.id, studentId))
          .limit(1);
        await tx.insert(notifications).values({
          studentId,
          userId: student?.userId ?? null,
          adminOnly: false,
          type: "programme_complete",
          title: "Programme Completion",
          body: "Congratulations on completing your Incepto Scholars programme.",
          actionUrl: "/scholars",
        });
      }

      return { fromStatus: enrolment.status, toStatus: input.status };
    });
  }

  async upsertDims(
    studentId: string,
    enrolmentId: string,
    input: UpsertDimsRequest,
    actor: Pick<Principal, "id">,
  ): Promise<{ dimsId: string }> {
    return this.db.transaction(async (tx) => {
      const [enrolment] = await tx
        .select({ id: enrolments.id })
        .from(enrolments)
        .where(
          and(
            eq(enrolments.id, enrolmentId),
            eq(enrolments.studentId, studentId),
          ),
        )
        .limit(1);
      if (!enrolment) {
        throw new NotFoundException("Enrolment not found.");
      }

      const [existing] = await tx
        .select({ id: dimsResponses.id })
        .from(dimsResponses)
        .where(eq(dimsResponses.enrolmentId, enrolmentId))
        .limit(1);

      const now = new Date();
      let dimsId: string;

      if (existing) {
        await tx
          .update(dimsResponses)
          .set({
            designScore: input.designScore,
            inquiryScore: input.inquiryScore,
            methodologyScore: input.methodologyScore,
            scholarlyWritingScore: input.scholarlyWritingScore,
            synthesisScore: input.synthesisScore,
            notes: input.notes ?? null,
            assessedBy: actor.id,
            assessedAt: now,
            updatedAt: now,
          })
          .where(eq(dimsResponses.id, existing.id));
        dimsId = existing.id;
      } else {
        const [created] = await tx
          .insert(dimsResponses)
          .values({
            enrolmentId,
            studentId,
            designScore: input.designScore,
            inquiryScore: input.inquiryScore,
            methodologyScore: input.methodologyScore,
            scholarlyWritingScore: input.scholarlyWritingScore,
            synthesisScore: input.synthesisScore,
            notes: input.notes ?? null,
            assessedBy: actor.id,
            assessedAt: now,
          })
          .returning({ id: dimsResponses.id });
        if (!created) {
          throw new BadRequestException("Failed to save DIMS scores.");
        }
        dimsId = created.id;
      }

      await tx.insert(enrolmentEvents).values({
        enrolmentId,
        eventType: "dims_updated",
        payload: {
          designScore: input.designScore,
          inquiryScore: input.inquiryScore,
          methodologyScore: input.methodologyScore,
          scholarlyWritingScore: input.scholarlyWritingScore,
          synthesisScore: input.synthesisScore,
        },
        actorId: actor.id,
      });

      return { dimsId };
    });
  }

  async autoArchiveWithdrawnEnrolments(now = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    return this.db.transaction(async (tx) => {
      const candidates = await tx
        .select({ id: enrolments.id })
        .from(enrolments)
        .where(
          and(
            eq(enrolments.status, "withdrawn"),
            lte(enrolments.withdrawnAt, cutoff),
          ),
        );

      if (candidates.length === 0) {
        return 0;
      }

      const ids = candidates.map((c) => c.id);
      await tx
        .update(enrolments)
        .set({
          status: "archived",
          archivedAt: now,
          updatedAt: now,
        })
        .where(inArray(enrolments.id, ids));

      await tx.insert(enrolmentEvents).values(
        ids.map((id) => ({
          enrolmentId: id,
          eventType: "auto_archived",
          payload: { graceDays: 90 },
          actorId: null,
        })),
      );

      return ids.length;
    });
  }

  async getPhaseManagement(
    studentId: string,
    enrolmentId: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<PhaseManagementResponse> {
    if (principal.role === "mentor") {
      await this.getStudentDetail(studentId, principal);
    }

    const [enrolment] = await this.db
      .select({ id: enrolments.id, studentId: enrolments.studentId })
      .from(enrolments)
      .where(
        and(
          eq(enrolments.id, enrolmentId),
          eq(enrolments.studentId, studentId),
        ),
      )
      .limit(1);
    if (!enrolment) {
      throw new NotFoundException(
        `Enrolment ${enrolmentId} not found for student ${studentId}.`,
      );
    }

    const assignmentRows = await this.db
      .select({
        id: phaseAssignments.id,
        enrolmentId: phaseAssignments.enrolmentId,
        phaseId: phaseAssignments.phaseId,
        phaseNo: phases.phaseNo,
        blockCode: phases.blockCode,
        label: phases.label,
        programmeType: phases.programmeType,
        coverageLevel: phases.coverageLevel,
        status: phaseAssignments.status,
        startedAt: phaseAssignments.startedAt,
        completedAt: phaseAssignments.completedAt,
        resumedAt: phaseAssignments.resumedAt,
        resumeReason: phaseAssignments.resumeReason,
      })
      .from(phaseAssignments)
      .innerJoin(phases, eq(phaseAssignments.phaseId, phases.id))
      .where(eq(phaseAssignments.enrolmentId, enrolmentId))
      .orderBy(asc(phases.phaseNo));

    const assignmentIds = assignmentRows.map((a) => a.id);
    const auditRows =
      assignmentIds.length === 0
        ? []
        : await this.db
            .select({
              id: phaseAuditLog.id,
              phaseAssignmentId: phaseAuditLog.phaseAssignmentId,
              studentId: phaseAuditLog.studentId,
              action: phaseAuditLog.action,
              fromStatus: phaseAuditLog.fromStatus,
              toStatus: phaseAuditLog.toStatus,
              reason: phaseAuditLog.reason,
              actorId: phaseAuditLog.actorId,
              actorName: users.name,
              createdAt: phaseAuditLog.createdAt,
            })
            .from(phaseAuditLog)
            .leftJoin(users, eq(phaseAuditLog.actorId, users.id))
            .where(inArray(phaseAuditLog.phaseAssignmentId, assignmentIds))
            .orderBy(desc(phaseAuditLog.createdAt));

    return {
      enrolmentId,
      studentId,
      assignments: assignmentRows.map((row) => ({
        id: row.id,
        enrolmentId: row.enrolmentId,
        phaseId: row.phaseId,
        phaseNo: row.phaseNo,
        blockCode: row.blockCode,
        label: row.label,
        programmeType: row.programmeType,
        coverageLevel: row.coverageLevel,
        status: row.status,
        startedAt: row.startedAt ? row.startedAt.toISOString() : null,
        completedAt: row.completedAt ? row.completedAt.toISOString() : null,
        resumedAt: row.resumedAt ? row.resumedAt.toISOString() : null,
        resumeReason: row.resumeReason,
      })),
      auditLog: auditRows.map((row) => ({
        id: row.id,
        phaseAssignmentId: row.phaseAssignmentId,
        studentId: row.studentId,
        action: row.action,
        fromStatus: row.fromStatus,
        toStatus: row.toStatus,
        reason: row.reason,
        actorId: row.actorId,
        actorName: row.actorName ?? null,
        createdAt: row.createdAt.toISOString(),
      })),
    };
  }

  async performPhaseAction(
    studentId: string,
    enrolmentId: string,
    input: PhaseResumeRevisitRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<PhaseManagementResponse> {
    if (actor.role !== "admin") {
      throw new ForbiddenException(
        "Only administrators can perform phase Resume/Revisit actions.",
      );
    }

    const now = new Date();

    await this.db.transaction(async (tx) => {
      const [enrolment] = await tx
        .select({
          id: enrolments.id,
          studentId: enrolments.studentId,
          studentUserId: students.userId,
        })
        .from(enrolments)
        .innerJoin(students, eq(enrolments.studentId, students.id))
        .where(
          and(
            eq(enrolments.id, enrolmentId),
            eq(enrolments.studentId, studentId),
          ),
        )
        .limit(1);

      if (!enrolment) {
        throw new NotFoundException(
          `Enrolment ${enrolmentId} not found for student ${studentId}.`,
        );
      }

      const assignments = await tx
        .select({
          id: phaseAssignments.id,
          phaseId: phaseAssignments.phaseId,
          phaseNo: phases.phaseNo,
          blockCode: phases.blockCode,
          label: phases.label,
          status: phaseAssignments.status,
          startedAt: phaseAssignments.startedAt,
        })
        .from(phaseAssignments)
        .innerJoin(phases, eq(phaseAssignments.phaseId, phases.id))
        .where(eq(phaseAssignments.enrolmentId, enrolmentId))
        .orderBy(asc(phases.phaseNo));

      const target = assignments.find((a) => a.phaseId === input.targetPhaseId);
      if (!target) {
        throw new NotFoundException(
          `Target phase ${input.targetPhaseId} not found in enrolment.`,
        );
      }

      const currentActive = assignments.find((a) => a.status === "in_progress");

      if (input.action === "revisit") {
        if (currentActive && currentActive.id !== target.id) {
          await tx
            .update(phaseAssignments)
            .set({ status: "paused", updatedAt: now })
            .where(eq(phaseAssignments.id, currentActive.id));

          await tx.insert(phaseAuditLog).values({
            phaseAssignmentId: currentActive.id,
            studentId,
            action: "revisit_pause",
            fromStatus: currentActive.status,
            toStatus: "paused",
            reason: input.reason,
            actorId: actor.id,
          });
        }

        await tx
          .update(phaseAssignments)
          .set({
            status: "in_progress",
            startedAt: target.startedAt ?? now,
            completedAt: null,
            resumedBy: actor.id,
            resumedAt: now,
            resumeReason: input.reason,
            updatedAt: now,
          })
          .where(eq(phaseAssignments.id, target.id));

        await tx.insert(phaseAuditLog).values({
          phaseAssignmentId: target.id,
          studentId,
          action: "revisit",
          fromStatus: target.status,
          toStatus: "in_progress",
          reason: input.reason,
          actorId: actor.id,
        });

        await tx.insert(notifications).values({
          studentId,
          userId: enrolment.studentUserId,
          adminOnly: false,
          type: "phase_reopened",
          title: `Phase Revisit: ${target.blockCode}`,
          body: `Your mentor team has reopened ${target.blockCode} (${target.label}) for additional review.`,
          actionUrl: "/scholars",
        });
      } else {
        // Resume (advance forward)
        if (currentActive && currentActive.id !== target.id) {
          await tx
            .update(phaseAssignments)
            .set({
              status: "completed",
              completedAt: now,
              updatedAt: now,
            })
            .where(eq(phaseAssignments.id, currentActive.id));

          await tx.insert(phaseAuditLog).values({
            phaseAssignmentId: currentActive.id,
            studentId,
            action: "resume_complete",
            fromStatus: currentActive.status,
            toStatus: "completed",
            reason: input.reason,
            actorId: actor.id,
          });
        }

        await tx
          .update(phaseAssignments)
          .set({
            status: "in_progress",
            startedAt: target.startedAt ?? now,
            completedAt: null,
            resumedBy: actor.id,
            resumedAt: now,
            resumeReason: input.reason,
            updatedAt: now,
          })
          .where(eq(phaseAssignments.id, target.id));

        await tx.insert(phaseAuditLog).values({
          phaseAssignmentId: target.id,
          studentId,
          action: "resume",
          fromStatus: target.status,
          toStatus: "in_progress",
          reason: input.reason,
          actorId: actor.id,
        });

        await tx.insert(notifications).values({
          studentId,
          userId: enrolment.studentUserId,
          adminOnly: false,
          type: "phase_reopened",
          title: `Phase Resumed: ${target.blockCode}`,
          body: `You have been advanced to ${target.blockCode} (${target.label}).`,
          actionUrl: "/scholars",
        });
      }
    });

    return this.getPhaseManagement(studentId, enrolmentId, actor);
  }
}
