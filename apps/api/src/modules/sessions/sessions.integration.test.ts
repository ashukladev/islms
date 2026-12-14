import { execFileSync } from "node:child_process";
import path from "node:path";
import {
  createDatabase,
  type Database,
  enrolments,
  mentoringSessions,
  notifications,
  phases,
  programmes,
  seedAcademicCatalogue,
  sessionNotesLog,
  students,
  users,
} from "@incepto/db";
import type { INestApplication } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { and, eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AchievementsRepository } from "../achievements/achievements.repository.js";
import { AchievementsService } from "../achievements/achievements.service.js";
import { AuditRepository } from "../auth/audit/audit.repository.js";
import { AuditService } from "../auth/audit/audit.service.js";
import type {
  AuthenticatedRequest,
  AuthPrincipal,
} from "../auth/auth.types.js";
import { AUTH_DATABASE } from "../auth/database.token.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import { PgBossService } from "../pg-boss/pg-boss.service.js";
import { SessionsController } from "./sessions.controller.js";
import { SessionsRepository } from "./sessions.repository.js";
import { SessionsService } from "./sessions.service.js";

function dockerAvailable() {
  try {
    execFileSync("docker", ["info"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

describe.runIf(dockerAvailable())(
  "Sessions & Dual Notes integration (PostgreSQL 18)",
  () => {
    let container: Awaited<ReturnType<PostgreSqlContainer["start"]>>;
    let database: ReturnType<typeof createDatabase>;
    let app: INestApplication;
    let sessionsService: SessionsService;
    let phaseId: string;
    let enrolmentId: string;
    let studentId: string;

    const adminPrincipal: AuthPrincipal = {
      id: "admin-2c-1",
      role: "admin",
      twoFactorEnabled: true,
      suspended: false,
      emailVerified: true,
    };
    const mentorAPrincipal: AuthPrincipal = {
      id: "mentor-2c-a",
      role: "mentor",
      twoFactorEnabled: false,
      suspended: false,
      emailVerified: true,
    };
    const mentorBPrincipal: AuthPrincipal = {
      id: "mentor-2c-b",
      role: "mentor",
      twoFactorEnabled: false,
      suspended: false,
      emailVerified: true,
    };
    const studentPrincipal: AuthPrincipal = {
      id: "student-2c-user",
      role: "student",
      twoFactorEnabled: false,
      suspended: false,
      emailVerified: true,
    };

    let activePrincipal: AuthPrincipal = adminPrincipal;

    beforeAll(async () => {
      container = await new PostgreSqlContainer("postgres:18-alpine")
        .withDatabase("islms_2c_test")
        .withUsername("islms")
        .withPassword("islms_test")
        .start();

      database = createDatabase(container.getConnectionUri());
      await migrate(database.db, {
        migrationsFolder: path.resolve(process.cwd(), "packages/db/migrations"),
      });
      await seedAcademicCatalogue(database.db);

      await database.db.insert(users).values([
        {
          id: adminPrincipal.id,
          name: "Admin 2C",
          email: "admin-2c@incepto.test",
          role: "admin",
          twoFactorEnabled: true,
        },
        {
          id: mentorAPrincipal.id,
          name: "Mentor Alpha",
          email: "mentor-a@incepto.test",
          role: "mentor",
        },
        {
          id: mentorBPrincipal.id,
          name: "Mentor Beta",
          email: "mentor-b@incepto.test",
          role: "mentor",
        },
        {
          id: studentPrincipal.id,
          name: "Priya Scholar",
          email: "priya@incepto.test",
          role: "student",
        },
      ]);

      const [phd] = await database.db
        .select({ id: programmes.id })
        .from(programmes)
        .where(eq(programmes.slug, "phd-crest"))
        .limit(1);
      if (!phd) throw new Error("Missing phd-crest programme");

      const [p0] = await database.db
        .select({ id: phases.id })
        .from(phases)
        .where(and(eq(phases.programmeId, phd.id), eq(phases.blockCode, "P0")))
        .limit(1);
      if (!p0) throw new Error("Missing P0 phase");
      phaseId = p0.id;

      const [stu] = await database.db
        .insert(students)
        .values({
          studentCode: "ISC-2026-9001",
          userId: studentPrincipal.id,
          fullName: "Priya Scholar",
          email: "priya@incepto.test",
        })
        .returning({ id: students.id });
      if (!stu) throw new Error("Failed to seed student");
      studentId = stu.id;

      const [enr] = await database.db
        .insert(enrolments)
        .values({
          studentId: stu.id,
          programmeId: phd.id,
          programmeType: "phd",
          mentorId: mentorAPrincipal.id,
          status: "active",
        })
        .returning({ id: enrolments.id });
      if (!enr) throw new Error("Failed to seed enrolment");
      enrolmentId = enr.id;

      const moduleRef = await Test.createTestingModule({
        controllers: [SessionsController],
        providers: [
          SessionsRepository,
          SessionsService,
          AuditRepository,
          AuditService,
          AchievementsRepository,
          AchievementsService,
          {
            provide: PgBossService,
            useValue: { registerCron: async () => {} },
          },
          {
            provide: AUTH_DATABASE,
            useValue: database.db as Database,
          },
          {
            provide: APP_GUARD,
            useClass: RolesGuard,
          },
        ],
      }).compile();

      app = moduleRef.createNestApplication();
      app.use((req: AuthenticatedRequest, _res: unknown, next: () => void) => {
        req.authPrincipal = activePrincipal;
        next();
      });
      await app.init();
      sessionsService = moduleRef.get(SessionsService);
    }, 120_000);

    afterAll(async () => {
      await app?.close();
      await database?.close();
      await container?.stop();
    });

    it("enforces Meet URL validation, mentor isolation, dual-note column exclusion, and append-only versioning", async () => {
      activePrincipal = adminPrincipal;
      const soon = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      const createRes = await request(app.getHttpServer())
        .post("/sessions")
        .send({
          enrolmentId,
          phaseId,
          sessionType: "Goal Setting",
          scheduledAt: soon,
          durationMins: 60,
        })
        .expect(201);

      const sessionId = createRes.body.id as string;
      expect(createRes.body.sessionLabel).toBe("S-01");
      expect(createRes.body.joinState).toBe("missing_48h");

      // Invalid Meet URL rejected
      await request(app.getHttpServer())
        .patch(`/sessions/${sessionId}/meet-url`)
        .send({ meetUrl: "https://zoom.us/j/123456" })
        .expect(400);

      // Valid Meet URL accepted + triggers session_meet_added notification (<48h)
      const meetRes = await request(app.getHttpServer())
        .patch(`/sessions/${sessionId}/meet-url`)
        .send({ meetUrl: "https://meet.google.com/abc-defg-hij" })
        .expect(200);
      expect(meetRes.body.meetUrl).toBe("https://meet.google.com/abc-defg-hij");

      const studentNotifs = await database.db
        .select()
        .from(notifications)
        .where(
          and(
            eq(notifications.studentId, studentId),
            eq(notifications.type, "session_meet_added"),
          ),
        );
      expect(studentNotifs.length).toBe(1);

      // Mentor A saves dual notes twice -> v1 logged in session_notes_log
      activePrincipal = mentorAPrincipal;
      await request(app.getHttpServer())
        .put(`/sessions/${sessionId}/notes`)
        .send({
          studentFeedback: "Initial constructive feedback",
          internalNotes: "CONFIDENTIAL_V1_RISK_FLAG",
        })
        .expect(200);

      const notesV2 = await request(app.getHttpServer())
        .put(`/sessions/${sessionId}/notes`)
        .send({
          studentFeedback: "Updated constructive feedback",
          internalNotes: "CONFIDENTIAL_V2_MENTOR_ONLY",
        })
        .expect(200);

      expect(notesV2.body.version).toBe(2);
      expect(notesV2.body.history).toHaveLength(1);
      expect(notesV2.body.history[0].internalNotes).toBe(
        "CONFIDENTIAL_V1_RISK_FLAG",
      );

      // Append-only trigger blocks UPDATE on session_notes_log
      await expect(
        database.db
          .update(sessionNotesLog)
          .set({ internalNotes: "TAMPERED" })
          .where(eq(sessionNotesLog.sessionId, sessionId)),
      ).rejects.toThrow();

      // Mentor B cross-cohort isolation
      activePrincipal = mentorBPrincipal;
      await request(app.getHttpServer())
        .get(`/sessions/${sessionId}`)
        .expect(403);
      await request(app.getHttpServer())
        .get(`/sessions/${sessionId}/notes`)
        .expect(403);

      const mentorBWorkload = await request(app.getHttpServer())
        .get("/sessions/workload")
        .expect(200);
      expect(mentorBWorkload.body.allMentors).toEqual([]);
      expect(mentorBWorkload.body.self.mentorId).toBe(mentorBPrincipal.id);

      // Student column-exclusion leak check (§10B)
      activePrincipal = studentPrincipal;
      const studentNotesRes = await request(app.getHttpServer())
        .get(`/sessions/${sessionId}/notes`)
        .expect(200);
      expect(studentNotesRes.body.studentFeedback).toBe(
        "Updated constructive feedback",
      );
      expect("internalNotes" in studentNotesRes.body).toBe(false);
      expect("history" in studentNotesRes.body).toBe(false);
    });

    it("runs 48h meet_missing, 24h session_upcoming, and auto no_show jobs", async () => {
      activePrincipal = adminPrincipal;
      const now = new Date();
      const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const threeHoursAgo = new Date(now.getTime() - 3 * 60 * 60 * 1000);

      await database.db.insert(mentoringSessions).values([
        {
          studentId,
          enrolmentId,
          phaseId,
          mentorId: mentorAPrincipal.id,
          sessionNo: 98,
          sessionType: "Upcoming Check",
          scheduledAt: in24h,
          durationMins: 60,
          status: "scheduled",
        },
        {
          studentId,
          enrolmentId,
          phaseId,
          mentorId: mentorAPrincipal.id,
          sessionNo: 99,
          sessionType: "Past Missed",
          scheduledAt: threeHoursAgo,
          durationMins: 60,
          status: "scheduled",
        },
      ]);

      const missingCreated = await sessionsService.runMeetMissingAlertJob(now);
      expect(missingCreated).toBeGreaterThanOrEqual(1);

      const upcomingSent =
        await sessionsService.runUpcomingSessionReminderJob(now);
      expect(upcomingSent).toBeGreaterThanOrEqual(1);

      const noShowCount = await sessionsService.runAutoNoShowJob(now);
      expect(noShowCount).toBeGreaterThanOrEqual(1);
    });
  },
);
