import type {
  CalendarMonthQuery,
  CalendarMonthResponse,
  CreateSessionRequest,
  MentorWorkloadResponse,
  Principal,
  SessionNotesDto,
  SessionStatus,
  SessionSummaryDto,
  SessionsListResponse,
  StudentSessionNoteDto,
  UpdateSessionRequest,
  UpsertSessionNotesRequest,
} from "@incepto/contracts";
import { Inject, Injectable, type OnModuleInit } from "@nestjs/common";
import { AchievementsService } from "../achievements/achievements.service.js";
import { AuditService } from "../auth/audit/audit.service.js";
import { PgBossService } from "../pg-boss/pg-boss.service.js";
import { SessionsRepository } from "./sessions.repository.js";

type Actor = Pick<Principal, "id" | "role">;

@Injectable()
export class SessionsService implements OnModuleInit {
  constructor(
    @Inject(SessionsRepository) private readonly repository: SessionsRepository,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(PgBossService) private readonly pgBoss: PgBossService,
    @Inject(AchievementsService)
    private readonly achievements: AchievementsService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.pgBoss.registerCron(
      "sessions_meet_missing_48h",
      "*/30 * * * *",
      async () => {
        await this.runMeetMissingAlertJob();
      },
    );

    await this.pgBoss.registerCron(
      "sessions_upcoming_24h",
      "0 * * * *",
      async () => {
        await this.runUpcomingSessionReminderJob();
      },
    );

    await this.pgBoss.registerCron(
      "sessions_auto_no_show",
      "*/30 * * * *",
      async () => {
        await this.runAutoNoShowJob();
      },
    );
  }

  listSessions(
    actor: Actor,
    filters?: {
      studentId?: string;
      phaseId?: string;
      status?: SessionStatus;
      missingMeetOnly?: boolean;
    },
  ): Promise<SessionsListResponse> {
    return this.repository.listSessions(actor, filters);
  }

  getSessionById(sessionId: string, actor: Actor): Promise<SessionSummaryDto> {
    return this.repository.getSessionById(sessionId, actor);
  }

  async createSession(
    input: CreateSessionRequest,
    actor: Actor,
  ): Promise<SessionSummaryDto> {
    const created = await this.repository.createSession(input, actor);
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "session.created",
      targetType: "session",
      targetId: created.id,
      metadata: {
        enrolmentId: created.enrolmentId,
        studentId: created.studentId,
        sessionNo: created.sessionNo,
        hasMeetUrl: Boolean(created.meetUrl),
      },
    });
    return created;
  }

  async updateSession(
    sessionId: string,
    input: UpdateSessionRequest,
    actor: Actor,
  ): Promise<SessionSummaryDto> {
    const updated = await this.repository.updateSession(
      sessionId,
      input,
      actor,
    );
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "session.updated",
      targetType: "session",
      targetId: updated.id,
      metadata: {
        scheduledAt: updated.scheduledAt,
        hasMeetUrl: Boolean(updated.meetUrl),
      },
    });
    return updated;
  }

  async attachMeetUrl(
    sessionId: string,
    meetUrl: string,
    actor: Actor,
  ): Promise<SessionSummaryDto> {
    const updated = await this.repository.attachMeetUrl(
      sessionId,
      meetUrl,
      actor,
    );
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "session.meet_url_attached",
      targetType: "session",
      targetId: updated.id,
      metadata: { sessionNo: updated.sessionNo },
    });
    await this.achievements.awardByTrigger(
      updated.studentId,
      "session_completed",
      `session:${updated.id}`,
    );
    return updated;
  }

  async completeSession(
    sessionId: string,
    actor: Actor,
  ): Promise<SessionSummaryDto> {
    const updated = await this.repository.completeSession(sessionId, actor);
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "session.completed",
      targetType: "session",
      targetId: updated.id,
      metadata: { sessionNo: updated.sessionNo },
    });
    await this.achievements.awardByTrigger(
      updated.studentId,
      "session_completed",
      `session:${updated.id}`,
    );
    return updated;
  }

  async cancelSession(
    sessionId: string,
    reason: string,
    actor: Actor,
  ): Promise<SessionSummaryDto> {
    const updated = await this.repository.cancelSession(
      sessionId,
      reason,
      actor,
    );
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "session.cancelled",
      targetType: "session",
      targetId: updated.id,
      metadata: { sessionNo: updated.sessionNo, reason },
    });
    return updated;
  }

  getSessionNotes(
    sessionId: string,
    actor: Actor,
  ): Promise<SessionNotesDto | StudentSessionNoteDto | null> {
    if (actor.role === "student") {
      return this.repository.getSessionNotesForStudent(sessionId, actor);
    }
    return this.repository.getSessionNotesForStaff(sessionId, actor);
  }

  async upsertSessionNotes(
    sessionId: string,
    input: UpsertSessionNotesRequest,
    actor: Actor,
  ): Promise<SessionNotesDto> {
    const saved = await this.repository.upsertSessionNotes(
      sessionId,
      input,
      actor,
    );
    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "session_notes.upserted",
      targetType: "session",
      targetId: sessionId,
      metadata: { version: saved.version },
    });
    return saved;
  }

  getCalendarMonth(
    query: CalendarMonthQuery,
    actor: Actor,
  ): Promise<CalendarMonthResponse> {
    return this.repository.getCalendarMonth(query, actor);
  }

  getMentorWorkload(actor: Actor): Promise<MentorWorkloadResponse> {
    return this.repository.getMentorWorkload(actor);
  }

  runMeetMissingAlertJob(now?: Date): Promise<number> {
    return this.repository.runMeetMissingAlertJob(now);
  }

  runUpcomingSessionReminderJob(now?: Date): Promise<number> {
    return this.repository.runUpcomingSessionReminderJob(now);
  }

  runAutoNoShowJob(now?: Date): Promise<number> {
    return this.repository.runAutoNoShowJob(now);
  }
}
