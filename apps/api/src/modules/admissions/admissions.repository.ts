import {
  type ApplicationDetailResponse,
  type ApplicationDto,
  type ApplicationStatus,
  type CreateApplicationRequest,
  canTransitionApplicationStatus,
  type Principal,
  type TransitionApplicationRequest,
} from "@incepto/contracts";
import {
  applicationStatusLog,
  applications,
  type Database,
  enrolments,
  notifications,
  programmes,
  users,
} from "@incepto/db";
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, asc, desc, eq } from "drizzle-orm";
import { AUTH_DATABASE } from "../auth/database.token.js";

@Injectable()
export class AdmissionsRepository {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  async listApplications(): Promise<{ applications: ApplicationDto[] }> {
    const rows = await this.db
      .select({
        id: applications.id,
        fullName: applications.fullName,
        email: applications.email,
        phone: applications.phone,
        programmeId: applications.programmeId,
        programmeName: programmes.name,
        programmeSlug: programmes.slug,
        programmeType: applications.programmeType,
        dbaTier: applications.dbaTier,
        status: applications.status,
        source: applications.source,
        researchTopic: applications.researchTopic,
        interviewAt: applications.interviewAt,
        interviewMeetUrl: applications.interviewMeetUrl,
        notes: applications.notes,
        reviewedBy: applications.reviewedBy,
        enrolledStudentId: enrolments.studentId,
        createdAt: applications.createdAt,
        updatedAt: applications.updatedAt,
      })
      .from(applications)
      .innerJoin(programmes, eq(applications.programmeId, programmes.id))
      .leftJoin(enrolments, eq(enrolments.applicationId, applications.id))
      .orderBy(desc(applications.createdAt));

    return {
      applications: rows.map((row) => ({
        id: row.id,
        fullName: row.fullName,
        email: row.email,
        phone: row.phone,
        programmeId: row.programmeId,
        programmeName: row.programmeName,
        programmeSlug: row.programmeSlug,
        programmeType: row.programmeType,
        dbaTier: row.dbaTier,
        status: row.status,
        source: row.source,
        researchTopic: row.researchTopic,
        interviewAt: row.interviewAt?.toISOString() ?? null,
        interviewMeetUrl: row.interviewMeetUrl,
        notes: row.notes,
        reviewedBy: row.reviewedBy,
        enrolledStudentId: row.enrolledStudentId ?? null,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      })),
    };
  }

  async getApplicationDetail(id: string): Promise<ApplicationDetailResponse> {
    const [row] = await this.db
      .select({
        id: applications.id,
        fullName: applications.fullName,
        email: applications.email,
        phone: applications.phone,
        programmeId: applications.programmeId,
        programmeName: programmes.name,
        programmeSlug: programmes.slug,
        programmeType: applications.programmeType,
        dbaTier: applications.dbaTier,
        status: applications.status,
        source: applications.source,
        researchTopic: applications.researchTopic,
        interviewAt: applications.interviewAt,
        interviewMeetUrl: applications.interviewMeetUrl,
        notes: applications.notes,
        reviewedBy: applications.reviewedBy,
        enrolledStudentId: enrolments.studentId,
        createdAt: applications.createdAt,
        updatedAt: applications.updatedAt,
      })
      .from(applications)
      .innerJoin(programmes, eq(applications.programmeId, programmes.id))
      .leftJoin(enrolments, eq(enrolments.applicationId, applications.id))
      .where(eq(applications.id, id))
      .limit(1);

    if (!row) {
      throw new NotFoundException("Application not found.");
    }

    const logRows = await this.db
      .select({
        id: applicationStatusLog.id,
        applicationId: applicationStatusLog.applicationId,
        fromStatus: applicationStatusLog.fromStatus,
        toStatus: applicationStatusLog.toStatus,
        reason: applicationStatusLog.reason,
        actorId: applicationStatusLog.actorId,
        actorName: users.name,
        createdAt: applicationStatusLog.createdAt,
      })
      .from(applicationStatusLog)
      .leftJoin(users, eq(applicationStatusLog.actorId, users.id))
      .where(eq(applicationStatusLog.applicationId, id))
      .orderBy(asc(applicationStatusLog.createdAt));

    return {
      application: {
        id: row.id,
        fullName: row.fullName,
        email: row.email,
        phone: row.phone,
        programmeId: row.programmeId,
        programmeName: row.programmeName,
        programmeSlug: row.programmeSlug,
        programmeType: row.programmeType,
        dbaTier: row.dbaTier,
        status: row.status,
        source: row.source,
        researchTopic: row.researchTopic,
        interviewAt: row.interviewAt?.toISOString() ?? null,
        interviewMeetUrl: row.interviewMeetUrl,
        notes: row.notes,
        reviewedBy: row.reviewedBy,
        enrolledStudentId: row.enrolledStudentId ?? null,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      },
      statusLog: logRows.map((log) => ({
        id: log.id,
        applicationId: log.applicationId,
        fromStatus: log.fromStatus,
        toStatus: log.toStatus,
        reason: log.reason,
        actorId: log.actorId,
        actorName: log.actorName,
        createdAt: log.createdAt.toISOString(),
      })),
    };
  }

  async createApplication(
    input: CreateApplicationRequest,
    actor: Pick<Principal, "id">,
  ): Promise<{ id: string }> {
    const normalizedEmail = input.email.trim().toLowerCase();

    return this.db.transaction(async (tx) => {
      const [programme] = await tx
        .select()
        .from(programmes)
        .where(eq(programmes.id, input.programmeId))
        .limit(1);
      if (!programme) {
        throw new NotFoundException("Programme not found.");
      }

      const [duplicate] = await tx
        .select({ id: applications.id })
        .from(applications)
        .where(
          and(
            eq(applications.email, normalizedEmail),
            eq(applications.programmeId, input.programmeId),
          ),
        )
        .limit(1);
      if (duplicate) {
        throw new ConflictException(
          "An application with this email already exists for the selected programme.",
        );
      }

      const [created] = await tx
        .insert(applications)
        .values({
          fullName: input.fullName.trim(),
          email: normalizedEmail,
          phone: input.phone ?? null,
          programmeId: programme.id,
          programmeType: programme.programmeType,
          dbaTier: programme.dbaTier,
          status: "received",
          source: input.source,
          researchTopic: input.researchTopic ?? null,
          notes: input.notes ?? null,
        })
        .returning({ id: applications.id });

      if (!created) {
        throw new BadRequestException("Failed to create application.");
      }

      await tx.insert(applicationStatusLog).values({
        applicationId: created.id,
        fromStatus: null,
        toStatus: "received",
        reason: "Application created",
        actorId: actor.id,
      });

      return { id: created.id };
    });
  }

  async findForTransition(id: string) {
    const [row] = await this.db
      .select()
      .from(applications)
      .where(eq(applications.id, id))
      .limit(1);
    if (!row) {
      throw new NotFoundException("Application not found.");
    }
    return row;
  }

  async applyTransition(
    id: string,
    fromStatus: ApplicationStatus,
    input: TransitionApplicationRequest,
    actor: Pick<Principal, "id">,
  ): Promise<void> {
    if (!canTransitionApplicationStatus(fromStatus, input.toStatus)) {
      throw new BadRequestException(
        `Invalid stage transition from '${fromStatus}' to '${input.toStatus}'.`,
      );
    }

    await this.db.transaction(async (tx) => {
      const now = new Date();
      const updates: Partial<typeof applications.$inferInsert> = {
        status: input.toStatus,
        reviewedBy: actor.id,
        updatedAt: now,
      };
      if (input.interviewAt !== undefined) {
        updates.interviewAt = input.interviewAt
          ? new Date(input.interviewAt)
          : null;
      }
      if (input.interviewMeetUrl !== undefined) {
        updates.interviewMeetUrl = input.interviewMeetUrl;
      }

      await tx.update(applications).set(updates).where(eq(applications.id, id));

      await tx.insert(applicationStatusLog).values({
        applicationId: id,
        fromStatus,
        toStatus: input.toStatus,
        reason: input.reason ?? null,
        actorId: actor.id,
      });

      if (input.toStatus === "offer_sent") {
        await tx.insert(notifications).values({
          studentId: null,
          userId: null,
          adminOnly: true,
          type: "offer_sent",
          title: "Offer Sent",
          body: `Offer sent for application ${id}.`,
          actionUrl: "/admin/applications",
        });
      }
    });
  }
}
