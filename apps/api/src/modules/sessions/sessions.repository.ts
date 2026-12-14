import type {
  CalendarMonthQuery,
  CalendarMonthResponse,
  CalendarSessionDto,
  CreateSessionRequest,
  MentorWorkloadItem,
  MentorWorkloadResponse,
  Principal,
  SessionNotesDto,
  SessionNotesLogEntryDto,
  SessionStatus,
  SessionSummaryDto,
  SessionsListResponse,
  StudentSessionNoteDto,
  UpdateSessionRequest,
  UpsertSessionNotesRequest,
} from "@incepto/contracts";
import {
  type Database,
  enrolments,
  mentoringSessions,
  notifications,
  phases,
  programmes,
  sessionNotes,
  sessionNotesLog,
  students,
  users,
} from "@incepto/db";
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  and,
  asc,
  desc,
  eq,
  gte,
  inArray,
  isNull,
  lt,
  lte,
  ne,
  sql,
} from "drizzle-orm";
import { AUTH_DATABASE } from "../auth/database.token.js";
import {
  computeSessionJoinState,
  formatSessionLabel,
  isSessionUpcoming,
  resolveCalendarColourKey,
} from "./sessions.policy.js";

type Actor = Pick<Principal, "id" | "role">;

const FORTY_EIGHT_HOURS_MS = 48 * 60 * 60 * 1000;

interface RawSessionRow {
  id: string;
  studentId: string;
  studentUserId: string | null;
  studentCode: string;
  studentName: string;
  enrolmentId: string;
  programmeId: string;
  programmeSlug: string;
  programmeName: string;
  programmeType: "phd" | "dba";
  phaseId: string;
  phaseNo: number;
  blockCode: string;
  phaseLabel: string;
  mentorId: string | null;
  mentorName: string | null;
  sessionNo: number;
  sessionType: string;
  scheduledAt: Date;
  durationMins: number;
  meetUrl: string | null;
  meetAddedAt: Date | null;
  meetAddedBy: string | null;
  status: SessionStatus;
  notified24h: boolean;
  cancelledReason: string | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  noteId: string | null;
  hasStudentFeedback: boolean;
}

function mapSessionSummary(
  row: RawSessionRow,
  now: Date = new Date(),
): SessionSummaryDto {
  return {
    id: row.id,
    studentId: row.studentId,
    studentCode: row.studentCode,
    studentName: row.studentName,
    enrolmentId: row.enrolmentId,
    programmeId: row.programmeId,
    programmeName: row.programmeName,
    programmeType: row.programmeType,
    phaseId: row.phaseId,
    phaseNo: row.phaseNo,
    blockCode: row.blockCode,
    phaseLabel: row.phaseLabel,
    mentorId: row.mentorId,
    mentorName: row.mentorName,
    sessionNo: row.sessionNo,
    sessionLabel: formatSessionLabel(row.sessionNo),
    sessionType: row.sessionType,
    scheduledAt: row.scheduledAt.toISOString(),
    durationMins: row.durationMins,
    meetUrl: row.meetUrl,
    meetAddedAt: row.meetAddedAt ? row.meetAddedAt.toISOString() : null,
    meetAddedBy: row.meetAddedBy,
    status: row.status,
    isUpcoming: isSessionUpcoming(
      { status: row.status, scheduledAt: row.scheduledAt },
      now,
    ),
    joinState: computeSessionJoinState(
      {
        status: row.status,
        scheduledAt: row.scheduledAt,
        meetUrl: row.meetUrl,
      },
      now,
    ),
    cancelledReason: row.cancelledReason,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    hasNotes: row.noteId !== null,
    hasStudentFeedback: row.hasStudentFeedback,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

@Injectable()
export class SessionsRepository {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  private baseSessionQuery() {
    return this.db
      .select({
        id: mentoringSessions.id,
        studentId: mentoringSessions.studentId,
        studentUserId: students.userId,
        studentCode: students.studentCode,
        studentName: students.fullName,
        enrolmentId: mentoringSessions.enrolmentId,
        programmeId: enrolments.programmeId,
        programmeSlug: programmes.slug,
        programmeName: programmes.name,
        programmeType: programmes.programmeType,
        phaseId: mentoringSessions.phaseId,
        phaseNo: phases.phaseNo,
        blockCode: phases.blockCode,
        phaseLabel: phases.label,
        mentorId: mentoringSessions.mentorId,
        mentorName: users.name,
        sessionNo: mentoringSessions.sessionNo,
        sessionType: mentoringSessions.sessionType,
        scheduledAt: mentoringSessions.scheduledAt,
        durationMins: mentoringSessions.durationMins,
        meetUrl: mentoringSessions.meetUrl,
        meetAddedAt: mentoringSessions.meetAddedAt,
        meetAddedBy: mentoringSessions.meetAddedBy,
        status: mentoringSessions.status,
        notified24h: mentoringSessions.notified24h,
        cancelledReason: mentoringSessions.cancelledReason,
        completedAt: mentoringSessions.completedAt,
        createdAt: mentoringSessions.createdAt,
        updatedAt: mentoringSessions.updatedAt,
        noteId: sessionNotes.id,
        hasStudentFeedback: sql<boolean>`(${sessionNotes.studentFeedback} is not null and length(trim(${sessionNotes.studentFeedback})) > 0)`,
      })
      .from(mentoringSessions)
      .innerJoin(students, eq(mentoringSessions.studentId, students.id))
      .innerJoin(enrolments, eq(mentoringSessions.enrolmentId, enrolments.id))
      .innerJoin(programmes, eq(enrolments.programmeId, programmes.id))
      .innerJoin(phases, eq(mentoringSessions.phaseId, phases.id))
      .leftJoin(users, eq(mentoringSessions.mentorId, users.id))
      .leftJoin(sessionNotes, eq(sessionNotes.sessionId, mentoringSessions.id));
  }

  private assertRowAccess(row: RawSessionRow, actor: Actor): void {
    if (actor.role === "admin") {
      return;
    }
    if (actor.role === "mentor" && row.mentorId === actor.id) {
      return;
    }
    if (actor.role === "student" && row.studentUserId === actor.id) {
      return;
    }
    throw new ForbiddenException("You do not have access to this session.");
  }

  private async fetchRawSessionOrThrow(
    sessionId: string,
    actor: Actor,
  ): Promise<RawSessionRow> {
    const [row] = await this.baseSessionQuery()
      .where(eq(mentoringSessions.id, sessionId))
      .limit(1);
    if (!row) {
      throw new NotFoundException("Session not found.");
    }
    this.assertRowAccess(row, actor);
    return row;
  }

  async listSessions(
    actor: Actor,
    filters: {
      studentId?: string;
      phaseId?: string;
      status?: SessionStatus;
      missingMeetOnly?: boolean;
    } = {},
  ): Promise<SessionsListResponse> {
    const conditions = [];

    if (actor.role === "mentor") {
      conditions.push(eq(mentoringSessions.mentorId, actor.id));
    } else if (actor.role === "student") {
      conditions.push(eq(students.userId, actor.id));
    }

    if (filters.studentId) {
      conditions.push(eq(mentoringSessions.studentId, filters.studentId));
    }
    if (filters.phaseId) {
      conditions.push(eq(mentoringSessions.phaseId, filters.phaseId));
    }
    if (filters.status) {
      conditions.push(eq(mentoringSessions.status, filters.status));
    }
    if (filters.missingMeetOnly) {
      conditions.push(
        and(
          eq(mentoringSessions.status, "scheduled"),
          isNull(mentoringSessions.meetUrl),
        ),
      );
    }

    const rows = await this.baseSessionQuery()
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(
        asc(mentoringSessions.scheduledAt),
        asc(mentoringSessions.sessionNo),
      );

    const now = new Date();
    const items = rows.map((row) => mapSessionSummary(row, now));
    return { items, total: items.length };
  }

  async getSessionById(
    sessionId: string,
    actor: Actor,
  ): Promise<SessionSummaryDto> {
    const row = await this.fetchRawSessionOrThrow(sessionId, actor);
    return mapSessionSummary(row, new Date());
  }

  async createSession(
    input: CreateSessionRequest,
    actor: Actor,
  ): Promise<SessionSummaryDto> {
    const now = new Date();
    const scheduledAt = new Date(input.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime())) {
      throw new BadRequestException("Invalid scheduledAt timestamp.");
    }

    const sessionId = await this.db.transaction(async (tx) => {
      const [enrolment] = await tx
        .select({
          id: enrolments.id,
          studentId: enrolments.studentId,
          programmeId: enrolments.programmeId,
          mentorId: enrolments.mentorId,
        })
        .from(enrolments)
        .where(eq(enrolments.id, input.enrolmentId))
        .limit(1);

      if (!enrolment) {
        throw new NotFoundException("Enrolment not found.");
      }

      const [phase] = await tx
        .select({ id: phases.id, programmeId: phases.programmeId })
        .from(phases)
        .where(eq(phases.id, input.phaseId))
        .limit(1);

      if (!phase || phase.programmeId !== enrolment.programmeId) {
        throw new BadRequestException(
          "Phase does not belong to the enrolment's programme.",
        );
      }

      const [maxRow] = await tx
        .select({
          maxNo: sql<number>`coalesce(max(${mentoringSessions.sessionNo}), 0)`,
        })
        .from(mentoringSessions)
        .where(eq(mentoringSessions.enrolmentId, enrolment.id));

      const nextNo = Number(maxRow?.maxNo ?? 0) + 1;
      const meetUrl = input.meetUrl ?? null;

      const [inserted] = await tx
        .insert(mentoringSessions)
        .values({
          studentId: enrolment.studentId,
          enrolmentId: enrolment.id,
          phaseId: phase.id,
          mentorId: input.mentorId ?? enrolment.mentorId ?? null,
          sessionNo: nextNo,
          sessionType: input.sessionType,
          scheduledAt,
          durationMins: input.durationMins,
          meetUrl,
          meetAddedAt: meetUrl ? now : null,
          meetAddedBy: meetUrl ? actor.id : null,
          status: "scheduled",
          createdBy: actor.id,
        })
        .returning({ id: mentoringSessions.id });

      if (!inserted) {
        throw new Error("Failed to insert session.");
      }

      if (
        meetUrl &&
        scheduledAt.getTime() - now.getTime() <= FORTY_EIGHT_HOURS_MS
      ) {
        await tx.insert(notifications).values({
          studentId: enrolment.studentId,
          adminOnly: false,
          type: "session_meet_added",
          title: `Google Meet link added for ${formatSessionLabel(nextNo)}`,
          body: `Your Google Meet link for ${input.sessionType} (${formatSessionLabel(nextNo)}) is now ready.`,
          actionUrl: `/scholars`,
        });
      }

      return inserted.id;
    });

    return this.getSessionById(sessionId, actor);
  }

  async updateSession(
    sessionId: string,
    input: UpdateSessionRequest,
    actor: Actor,
  ): Promise<SessionSummaryDto> {
    const existing = await this.fetchRawSessionOrThrow(sessionId, actor);
    if (existing.status !== "scheduled") {
      throw new BadRequestException("Only scheduled sessions can be edited.");
    }

    const now = new Date();
    const nextScheduledAt = input.scheduledAt
      ? new Date(input.scheduledAt)
      : existing.scheduledAt;
    if (Number.isNaN(nextScheduledAt.getTime())) {
      throw new BadRequestException("Invalid scheduledAt timestamp.");
    }

    if (input.phaseId && input.phaseId !== existing.phaseId) {
      const [phase] = await this.db
        .select({ id: phases.id, programmeId: phases.programmeId })
        .from(phases)
        .where(eq(phases.id, input.phaseId))
        .limit(1);
      if (!phase || phase.programmeId !== existing.programmeId) {
        throw new BadRequestException(
          "Phase does not belong to the enrolment's programme.",
        );
      }
    }

    const meetChanged =
      input.meetUrl !== undefined && input.meetUrl !== existing.meetUrl;
    const nextMeetUrl =
      input.meetUrl !== undefined ? input.meetUrl : existing.meetUrl;

    await this.db.transaction(async (tx) => {
      await tx
        .update(mentoringSessions)
        .set({
          scheduledAt: nextScheduledAt,
          durationMins: input.durationMins ?? existing.durationMins,
          sessionType: input.sessionType ?? existing.sessionType,
          phaseId: input.phaseId ?? existing.phaseId,
          mentorId:
            input.mentorId !== undefined ? input.mentorId : existing.mentorId,
          meetUrl: nextMeetUrl,
          meetAddedAt: meetChanged
            ? nextMeetUrl
              ? now
              : null
            : existing.meetAddedAt,
          meetAddedBy: meetChanged
            ? nextMeetUrl
              ? actor.id
              : null
            : existing.meetAddedBy,
          updatedAt: now,
        })
        .where(eq(mentoringSessions.id, sessionId));

      if (
        meetChanged &&
        nextMeetUrl &&
        nextScheduledAt.getTime() - now.getTime() <= FORTY_EIGHT_HOURS_MS
      ) {
        await tx.insert(notifications).values({
          studentId: existing.studentId,
          adminOnly: false,
          type: "session_meet_added",
          title: `Google Meet link added for ${formatSessionLabel(existing.sessionNo)}`,
          body: `Your Google Meet link for ${input.sessionType ?? existing.sessionType} is now ready.`,
          actionUrl: `/scholars`,
        });
      }
    });

    return this.getSessionById(sessionId, actor);
  }

  async attachMeetUrl(
    sessionId: string,
    meetUrl: string,
    actor: Actor,
  ): Promise<SessionSummaryDto> {
    return this.updateSession(sessionId, { meetUrl }, actor);
  }

  async completeSession(
    sessionId: string,
    actor: Actor,
  ): Promise<SessionSummaryDto> {
    const existing = await this.fetchRawSessionOrThrow(sessionId, actor);
    if (existing.status !== "scheduled") {
      throw new BadRequestException(
        "Only scheduled sessions can be marked completed.",
      );
    }
    const now = new Date();
    await this.db
      .update(mentoringSessions)
      .set({
        status: "completed",
        completedAt: now,
        updatedAt: now,
      })
      .where(eq(mentoringSessions.id, sessionId));

    return this.getSessionById(sessionId, actor);
  }

  async cancelSession(
    sessionId: string,
    reason: string,
    actor: Actor,
  ): Promise<SessionSummaryDto> {
    const existing = await this.fetchRawSessionOrThrow(sessionId, actor);
    if (existing.status !== "scheduled") {
      throw new BadRequestException(
        "Only scheduled sessions can be cancelled.",
      );
    }
    const now = new Date();
    await this.db
      .update(mentoringSessions)
      .set({
        status: "cancelled",
        cancelledReason: reason,
        updatedAt: now,
      })
      .where(eq(mentoringSessions.id, sessionId));

    return this.getSessionById(sessionId, actor);
  }

  async getSessionNotesForStaff(
    sessionId: string,
    actor: Actor,
  ): Promise<SessionNotesDto | null> {
    if (actor.role === "student") {
      throw new ForbiddenException("Students cannot access staff notes.");
    }
    await this.fetchRawSessionOrThrow(sessionId, actor);

    const [note] = await this.db
      .select()
      .from(sessionNotes)
      .where(eq(sessionNotes.sessionId, sessionId))
      .limit(1);

    if (!note) {
      return null;
    }

    const historyRows = await this.db
      .select({
        id: sessionNotesLog.id,
        sessionNoteId: sessionNotesLog.sessionNoteId,
        sessionId: sessionNotesLog.sessionId,
        studentFeedback: sessionNotesLog.studentFeedback,
        internalNotes: sessionNotesLog.internalNotes,
        version: sessionNotesLog.version,
        editedBy: sessionNotesLog.editedBy,
        editedByName: users.name,
        editedAt: sessionNotesLog.editedAt,
      })
      .from(sessionNotesLog)
      .leftJoin(users, eq(sessionNotesLog.editedBy, users.id))
      .where(eq(sessionNotesLog.sessionId, sessionId))
      .orderBy(desc(sessionNotesLog.version));

    const history: SessionNotesLogEntryDto[] = historyRows.map((entry) => ({
      id: entry.id,
      sessionNoteId: entry.sessionNoteId,
      sessionId: entry.sessionId,
      studentFeedback: entry.studentFeedback,
      internalNotes: entry.internalNotes,
      version: entry.version,
      editedBy: entry.editedBy,
      editedByName: entry.editedByName,
      editedAt: entry.editedAt.toISOString(),
    }));

    return {
      id: note.id,
      sessionId: note.sessionId,
      studentFeedback: note.studentFeedback,
      internalNotes: note.internalNotes,
      version: note.version,
      createdBy: note.createdBy,
      updatedBy: note.updatedBy,
      createdAt: note.createdAt.toISOString(),
      updatedAt: note.updatedAt.toISOString(),
      history,
    };
  }

  /**
   * Student-safe notes query (§10B API Security Rule):
   * Explicitly selects ONLY id, sessionId, studentFeedback, updatedAt — NEVER internalNotes.
   */
  async getSessionNotesForStudent(
    sessionId: string,
    actor: Actor,
  ): Promise<StudentSessionNoteDto | null> {
    await this.fetchRawSessionOrThrow(sessionId, actor);

    const [note] = await this.db
      .select({
        id: sessionNotes.id,
        sessionId: sessionNotes.sessionId,
        studentFeedback: sessionNotes.studentFeedback,
        updatedAt: sessionNotes.updatedAt,
      })
      .from(sessionNotes)
      .where(eq(sessionNotes.sessionId, sessionId))
      .limit(1);

    if (!note) {
      return null;
    }

    return {
      id: note.id,
      sessionId: note.sessionId,
      studentFeedback: note.studentFeedback,
      updatedAt: note.updatedAt.toISOString(),
    };
  }

  async upsertSessionNotes(
    sessionId: string,
    input: UpsertSessionNotesRequest,
    actor: Actor,
  ): Promise<SessionNotesDto> {
    if (actor.role === "student") {
      throw new ForbiddenException("Students cannot edit session notes.");
    }
    await this.fetchRawSessionOrThrow(sessionId, actor);

    const now = new Date();
    await this.db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(sessionNotes)
        .where(eq(sessionNotes.sessionId, sessionId))
        .limit(1);

      if (!existing) {
        await tx.insert(sessionNotes).values({
          sessionId,
          studentFeedback: input.studentFeedback ?? null,
          internalNotes: input.internalNotes ?? null,
          createdBy: actor.id,
          updatedBy: actor.id,
          version: 1,
          createdAt: now,
          updatedAt: now,
        });
        return;
      }

      await tx.insert(sessionNotesLog).values({
        sessionNoteId: existing.id,
        sessionId: existing.sessionId,
        studentFeedback: existing.studentFeedback,
        internalNotes: existing.internalNotes,
        version: existing.version,
        editedBy: actor.id,
        editedAt: now,
      });

      await tx
        .update(sessionNotes)
        .set({
          studentFeedback:
            input.studentFeedback !== undefined
              ? input.studentFeedback
              : existing.studentFeedback,
          internalNotes:
            input.internalNotes !== undefined
              ? input.internalNotes
              : existing.internalNotes,
          updatedBy: actor.id,
          version: existing.version + 1,
          updatedAt: now,
        })
        .where(eq(sessionNotes.id, existing.id));
    });

    const notes = await this.getSessionNotesForStaff(sessionId, actor);
    if (!notes) {
      throw new Error("Failed to load saved session notes.");
    }
    return notes;
  }

  async getCalendarMonth(
    query: CalendarMonthQuery,
    actor: Actor,
  ): Promise<CalendarMonthResponse> {
    const monthStart = new Date(
      Date.UTC(query.year, query.month - 1, 1, 0, 0, 0),
    );
    const monthEnd = new Date(Date.UTC(query.year, query.month, 1, 0, 0, 0));

    const conditions = [
      gte(mentoringSessions.scheduledAt, monthStart),
      lt(mentoringSessions.scheduledAt, monthEnd),
    ];

    if (actor.role === "mentor") {
      conditions.push(eq(mentoringSessions.mentorId, actor.id));
    } else if (actor.role === "student") {
      conditions.push(eq(students.userId, actor.id));
    } else if (query.mentorId) {
      conditions.push(eq(mentoringSessions.mentorId, query.mentorId));
    }

    if (query.programmeId) {
      conditions.push(eq(enrolments.programmeId, query.programmeId));
    }

    const rows = await this.baseSessionQuery()
      .where(and(...conditions))
      .orderBy(asc(mentoringSessions.scheduledAt));

    const now = new Date();
    const items: CalendarSessionDto[] = rows.map((row) => ({
      ...mapSessionSummary(row, now),
      colourKey: resolveCalendarColourKey(
        {
          status: row.status,
          scheduledAt: row.scheduledAt,
          programmeSlug: row.programmeSlug,
          programmeType: row.programmeType,
          blockCode: row.blockCode,
          phaseNo: row.phaseNo,
        },
        now,
      ),
    }));

    return {
      year: query.year,
      month: query.month,
      items,
    };
  }

  async getMentorWorkload(actor: Actor): Promise<MentorWorkloadResponse> {
    if (actor.role === "student") {
      throw new ForbiddenException("Students cannot access mentor workload.");
    }

    const now = new Date();
    const dayOfWeek = now.getUTCDay();
    const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const weekStart = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + diffToMonday,
        0,
        0,
        0,
      ),
    );
    const weekEnd = new Date(weekStart.getTime() + 7 * 24 * 60 * 60 * 1000);
    const next7DaysEnd = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

    const targetMentors =
      actor.role === "admin"
        ? await this.db
            .select({
              id: users.id,
              name: users.name,
              email: users.email,
              role: users.role,
            })
            .from(users)
            .where(inArray(users.role, ["mentor", "admin"]))
            .orderBy(asc(users.name))
        : await this.db
            .select({
              id: users.id,
              name: users.name,
              email: users.email,
              role: users.role,
            })
            .from(users)
            .where(eq(users.id, actor.id))
            .limit(1);

    const mentorIds = targetMentors.map((m) => m.id);
    if (mentorIds.length === 0) {
      return { self: null, allMentors: [] };
    }

    const enrolmentRows = await this.db
      .select({
        mentorId: enrolments.mentorId,
        programmeType: enrolments.programmeType,
        status: enrolments.status,
      })
      .from(enrolments)
      .where(
        and(
          inArray(enrolments.mentorId, mentorIds),
          inArray(enrolments.status, ["active", "reactivated"]),
        ),
      );

    const sessionRows = await this.baseSessionQuery()
      .where(inArray(mentoringSessions.mentorId, mentorIds))
      .orderBy(asc(mentoringSessions.scheduledAt));

    const buildWorkloadItem = (mentor: {
      id: string;
      name: string;
      email: string;
    }): MentorWorkloadItem => {
      const mentorEnrolments = enrolmentRows.filter(
        (e) => e.mentorId === mentor.id,
      );
      const phdStudents = mentorEnrolments.filter(
        (e) => e.programmeType === "phd",
      ).length;
      const dbaStudents = mentorEnrolments.filter(
        (e) => e.programmeType === "dba",
      ).length;

      const mentorSessions = sessionRows.filter(
        (s) => s.mentorId === mentor.id,
      );
      const sessionsThisWeek = mentorSessions.filter(
        (s) =>
          s.status !== "cancelled" &&
          s.scheduledAt >= weekStart &&
          s.scheduledAt < weekEnd,
      ).length;

      const notesPending = mentorSessions.filter(
        (s) => s.status === "completed" && !s.hasStudentFeedback,
      ).length;

      const upcomingSessions = mentorSessions
        .filter(
          (s) =>
            s.status === "scheduled" &&
            s.scheduledAt >= now &&
            s.scheduledAt <= next7DaysEnd,
        )
        .slice(0, 10)
        .map((s) => mapSessionSummary(s, now));

      return {
        mentorId: mentor.id,
        mentorName: mentor.name,
        mentorEmail: mentor.email,
        phdStudents,
        dbaStudents,
        totalStudents: phdStudents + dbaStudents,
        sessionsThisWeek,
        notesPending,
        upcomingSessions,
      };
    };

    const items = targetMentors.map(buildWorkloadItem);
    const selfItem = items.find((item) => item.mentorId === actor.id) ?? null;

    return {
      self: selfItem,
      allMentors: actor.role === "admin" ? items : [],
    };
  }

  async runMeetMissingAlertJob(now: Date = new Date()): Promise<number> {
    const horizon = new Date(now.getTime() + FORTY_EIGHT_HOURS_MS);
    const missing = await this.db
      .select({
        id: mentoringSessions.id,
        sessionNo: mentoringSessions.sessionNo,
        studentName: students.fullName,
      })
      .from(mentoringSessions)
      .innerJoin(students, eq(mentoringSessions.studentId, students.id))
      .where(
        and(
          eq(mentoringSessions.status, "scheduled"),
          isNull(mentoringSessions.meetUrl),
          gte(mentoringSessions.scheduledAt, now),
          lte(mentoringSessions.scheduledAt, horizon),
        ),
      );

    let created = 0;
    for (const row of missing) {
      const actionUrl = `/admin/sessions/meet-links?sessionId=${row.id}`;
      const [existing] = await this.db
        .select({ id: notifications.id })
        .from(notifications)
        .where(
          and(
            eq(notifications.type, "meet_missing"),
            eq(notifications.actionUrl, actionUrl),
          ),
        )
        .limit(1);

      if (!existing) {
        await this.db.insert(notifications).values({
          adminOnly: true,
          type: "meet_missing",
          title: `Missing Google Meet link for ${formatSessionLabel(row.sessionNo)}`,
          body: `${row.studentName} has a scheduled session within 48 hours without a Google Meet URL.`,
          actionUrl,
        });
        created += 1;
      }
    }
    return created;
  }

  async runUpcomingSessionReminderJob(now: Date = new Date()): Promise<number> {
    const windowStart = new Date(now.getTime() + 23 * 60 * 60 * 1000);
    const windowEnd = new Date(now.getTime() + 25 * 60 * 60 * 1000);

    const upcoming = await this.db
      .select({
        id: mentoringSessions.id,
        studentId: mentoringSessions.studentId,
        sessionNo: mentoringSessions.sessionNo,
        sessionType: mentoringSessions.sessionType,
        scheduledAt: mentoringSessions.scheduledAt,
      })
      .from(mentoringSessions)
      .where(
        and(
          eq(mentoringSessions.status, "scheduled"),
          eq(mentoringSessions.notified24h, false),
          gte(mentoringSessions.scheduledAt, windowStart),
          lte(mentoringSessions.scheduledAt, windowEnd),
        ),
      );

    let notified = 0;
    for (const row of upcoming) {
      await this.db.transaction(async (tx) => {
        await tx.insert(notifications).values({
          studentId: row.studentId,
          adminOnly: false,
          type: "session_upcoming",
          title: `Upcoming session ${formatSessionLabel(row.sessionNo)} in 24h`,
          body: `Reminder: Your ${row.sessionType} session (${formatSessionLabel(row.sessionNo)}) is scheduled for ${row.scheduledAt.toISOString()}.`,
          actionUrl: `/scholars`,
        });

        await tx
          .update(mentoringSessions)
          .set({ notified24h: true, updatedAt: now })
          .where(
            and(
              eq(mentoringSessions.id, row.id),
              ne(mentoringSessions.notified24h, true),
            ),
          );
      });
      notified += 1;
    }

    return notified;
  }

  async runAutoNoShowJob(now: Date = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - 2 * 60 * 60 * 1000);
    const updated = await this.db
      .update(mentoringSessions)
      .set({ status: "no_show", updatedAt: now })
      .where(
        and(
          eq(mentoringSessions.status, "scheduled"),
          lte(mentoringSessions.scheduledAt, cutoff),
        ),
      )
      .returning({ id: mentoringSessions.id });

    return updated.length;
  }
}
