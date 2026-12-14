import { execFileSync } from "node:child_process";
import path from "node:path";
import {
  accounts,
  applicationStatusLog,
  auditLogs,
  createDatabase,
  type Database,
  enrolmentEvents,
  enrolments,
  notifications,
  paymentRecords,
  phaseAssignments,
  programmes,
  seedAcademicCatalogue,
  students,
  users,
} from "@incepto/db";
import type { INestApplication } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { Test } from "@nestjs/testing";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { eq } from "drizzle-orm";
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
import { StudentsController } from "../students/students.controller.js";
import { StudentsRepository } from "../students/students.repository.js";
import { StudentsService } from "../students/students.service.js";
import { AdmissionsController } from "./admissions.controller.js";
import { AdmissionsRepository } from "./admissions.repository.js";
import { AdmissionsService } from "./admissions.service.js";

function dockerAvailable() {
  try {
    execFileSync("docker", ["info"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

describe.runIf(dockerAvailable())(
  "Admissions & Students integration (PostgreSQL 18)",
  () => {
    let container: Awaited<ReturnType<PostgreSqlContainer["start"]>>;
    let database: ReturnType<typeof createDatabase>;
    let app: INestApplication;
    let studentsService: StudentsService;
    let phdProgrammeId: string;
    let activePrincipal: AuthPrincipal = {
      id: "admin-2b-1",
      role: "admin",
      twoFactorEnabled: true,
      suspended: false,
      emailVerified: true,
    };

    beforeAll(async () => {
      container = await new PostgreSqlContainer("postgres:18-alpine")
        .withDatabase("islms_2b_test")
        .withUsername("islms")
        .withPassword("islms_test")
        .start();

      database = createDatabase(container.getConnectionUri());
      await migrate(database.db, {
        migrationsFolder: path.resolve(process.cwd(), "packages/db/migrations"),
      });
      await seedAcademicCatalogue(database.db);

      const [phd] = await database.db
        .select({ id: programmes.id })
        .from(programmes)
        .where(eq(programmes.slug, "phd-crest"))
        .limit(1);
      if (!phd) {
        throw new Error("Expected phd-crest seed programme");
      }
      phdProgrammeId = phd.id;

      await database.db.insert(users).values([
        {
          id: "admin-2b-1",
          name: "Admin 2B",
          email: "admin-2b@incepto.local",
          role: "admin",
          emailVerified: true,
          twoFactorEnabled: true,
        },
        {
          id: "mentor-2b-1",
          name: "Dr. Assigned",
          email: "mentor-2b-1@incepto.local",
          role: "mentor",
          emailVerified: true,
        },
        {
          id: "mentor-2b-2",
          name: "Dr. Other",
          email: "mentor-2b-2@incepto.local",
          role: "mentor",
          emailVerified: true,
        },
      ]);

      const moduleRef = await Test.createTestingModule({
        controllers: [AdmissionsController, StudentsController],
        providers: [
          {
            provide: AUTH_DATABASE,
            useValue: database.db satisfies Database,
          },
          AuditRepository,
          AuditService,
          AchievementsRepository,
          AchievementsService,
          {
            provide: PgBossService,
            useValue: { registerCron: async () => {} },
          },
          StudentsRepository,
          StudentsService,
          AdmissionsRepository,
          AdmissionsService,
          {
            provide: APP_GUARD,
            useValue: {
              canActivate: (context: {
                switchToHttp: () => {
                  getRequest: () => AuthenticatedRequest;
                };
              }) => {
                context.switchToHttp().getRequest().authPrincipal =
                  activePrincipal;
                return true;
              },
            },
          },
          { provide: APP_GUARD, useClass: RolesGuard },
        ],
      }).compile();

      studentsService = moduleRef.get(StudentsService);
      app = moduleRef.createNestApplication();
      await app.init();
    }, 120_000);

    afterAll(async () => {
      await app?.close();
      await database?.close();
      await container?.stop();
    });

    it("enforces pipeline transitions, triggers §30A enrolment, and isolates mentor access", async () => {
      const server = app.getHttpServer();

      // 1. Create application
      const createRes = await request(server)
        .post("/applications")
        .send({
          fullName: "Neha Kulkarni",
          email: "neha.kulkarni@example.com",
          programmeId: phdProgrammeId,
          source: "application",
        })
        .expect(201);

      const appId = (createRes.body as { id: string }).id;
      expect(appId).toBeTruthy();

      // 2. Duplicate (email, programmeId) rejected
      await request(server)
        .post("/applications")
        .send({
          fullName: "Neha Kulkarni",
          email: "neha.kulkarni@example.com",
          programmeId: phdProgrammeId,
        })
        .expect(409);

      // 3. Stage skipping rejected
      await request(server)
        .post(`/applications/${appId}/transition`)
        .send({ toStatus: "shortlisted" })
        .expect(400);

      // 4. Valid pipeline transitions through offer_sent -> enrolled
      await request(server)
        .post(`/applications/${appId}/transition`)
        .send({ toStatus: "under_review" })
        .expect(201);
      await request(server)
        .post(`/applications/${appId}/transition`)
        .send({ toStatus: "shortlisted" })
        .expect(201);
      await request(server)
        .post(`/applications/${appId}/transition`)
        .send({
          toStatus: "interview_scheduled",
          interviewAt: "2027-02-10T10:00:00.000Z",
          interviewMeetUrl: "https://meet.google.com/abc-defg-hij",
        })
        .expect(201);
      await request(server)
        .post(`/applications/${appId}/transition`)
        .send({ toStatus: "offer_sent" })
        .expect(201);

      const enrolRes = await request(server)
        .post(`/applications/${appId}/transition`)
        .send({
          toStatus: "enrolled",
          mentorId: "mentor-2b-1",
          paymentPlan: "50-50",
        })
        .expect(201);

      const enrolmentBody = (
        enrolRes.body as {
          enrolment: { studentId: string; studentCode: string; userId: string };
        }
      ).enrolment;
      expect(enrolmentBody.studentCode).toMatch(/^ISC-\d{4}-0001$/);

      // Verify transactional DB side effects
      const [studentRow] = await database.db
        .select()
        .from(students)
        .where(eq(students.id, enrolmentBody.studentId));
      expect(studentRow?.userId).toBe(enrolmentBody.userId);

      const accountRows = await database.db
        .select()
        .from(accounts)
        .where(eq(accounts.userId, enrolmentBody.userId));
      expect(accountRows.length).toBe(1);

      const [enrolmentRow] = await database.db
        .select()
        .from(enrolments)
        .where(eq(enrolments.studentId, enrolmentBody.studentId));
      expect(enrolmentRow?.applicationId).toBe(appId);

      const assignmentRows = await database.db
        .select()
        .from(phaseAssignments)
        .where(eq(phaseAssignments.studentId, enrolmentBody.studentId));
      expect(assignmentRows.length).toBe(6);
      expect(
        assignmentRows.filter((a) => a.status === "in_progress").length,
      ).toBe(1);

      const paymentRows = await database.db
        .select()
        .from(paymentRecords)
        .where(eq(paymentRecords.studentId, enrolmentBody.studentId));
      expect(paymentRows.length).toBe(2);

      const notifRows = await database.db
        .select()
        .from(notifications)
        .where(eq(notifications.studentId, enrolmentBody.studentId));
      expect(notifRows.some((n) => n.type === "welcome")).toBe(true);

      const statusLogs = await database.db
        .select()
        .from(applicationStatusLog)
        .where(eq(applicationStatusLog.applicationId, appId));
      expect(statusLogs.length).toBe(6);

      const audits = await database.db.select().from(auditLogs);
      expect(audits.some((a) => a.action === "student.enrolled")).toBe(true);

      // 5. Mentor isolation: assigned mentor can read, unassigned mentor gets 403
      activePrincipal = {
        id: "mentor-2b-1",
        role: "mentor",
        twoFactorEnabled: false,
        suspended: false,
        emailVerified: true,
      };
      const mentor1List = await request(server).get("/students").expect(200);
      expect(
        (mentor1List.body as { students: unknown[] }).students.length,
      ).toBe(1);
      await request(server)
        .get(`/students/${enrolmentBody.studentId}`)
        .expect(200);

      activePrincipal = {
        id: "mentor-2b-2",
        role: "mentor",
        twoFactorEnabled: false,
        suspended: false,
        emailVerified: true,
      };
      const mentor2List = await request(server).get("/students").expect(200);
      expect(
        (mentor2List.body as { students: unknown[] }).students.length,
      ).toBe(0);
      await request(server)
        .get(`/students/${enrolmentBody.studentId}`)
        .expect(403);

      // 6. Auto-archive after 90-day withdrawn grace period
      activePrincipal = {
        id: "admin-2b-1",
        role: "admin",
        twoFactorEnabled: true,
        suspended: false,
        emailVerified: true,
      };
      if (enrolmentRow) {
        const oldWithdrawn = new Date(Date.now() - 95 * 24 * 60 * 60 * 1000);
        await database.db
          .update(enrolments)
          .set({ status: "withdrawn", withdrawnAt: oldWithdrawn })
          .where(eq(enrolments.id, enrolmentRow.id));

        const archivedCount =
          await studentsService.autoArchiveWithdrawnEnrolments();
        expect(archivedCount).toBe(1);

        const [afterArchive] = await database.db
          .select()
          .from(enrolments)
          .where(eq(enrolments.id, enrolmentRow.id));
        expect(afterArchive?.status).toBe("archived");

        const events = await database.db
          .select()
          .from(enrolmentEvents)
          .where(eq(enrolmentEvents.enrolmentId, enrolmentRow.id));
        expect(events.some((e) => e.eventType === "auto_archived")).toBe(true);
      }
    });
  },
);
