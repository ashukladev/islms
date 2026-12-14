import { execFileSync } from "node:child_process";
import path from "node:path";
import {
  sessions as authSessions,
  createDatabase,
  type Database,
  enrolments,
  paymentRecords,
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
import { AdminUsersController } from "../admin-users/admin-users.controller.js";
import { AdminUsersService } from "../admin-users/admin-users.service.js";
import { AssessmentsController } from "../assessments/assessments.controller.js";
import { AssessmentsRepository } from "../assessments/assessments.repository.js";
import { AssessmentsService } from "../assessments/assessments.service.js";
import { AuditController } from "../audit/audit.module.js";
import { AuditRepository } from "../auth/audit/audit.repository.js";
import { AuditService } from "../auth/audit/audit.service.js";
import type {
  AuthenticatedRequest,
  AuthPrincipal,
} from "../auth/auth.types.js";
import { AUTH_DATABASE } from "../auth/database.token.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import { DashboardController } from "../dashboard/dashboard.controller.js";
import { DashboardService } from "../dashboard/dashboard.service.js";
import { NotificationsController } from "../notifications/notifications.controller.js";
import { NotificationsRepository } from "../notifications/notifications.repository.js";
import { NotificationsService } from "../notifications/notifications.service.js";
import { PgBossService } from "../pg-boss/pg-boss.service.js";
import { PaymentsController } from "./payments.controller.js";
import { PaymentsRepository } from "./payments.repository.js";
import { PaymentsService } from "./payments.service.js";

function dockerAvailable() {
  try {
    execFileSync("docker", ["info"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

describe.runIf(dockerAvailable())(
  "Phase 2E Operations integration (PostgreSQL 18)",
  () => {
    let container: Awaited<ReturnType<PostgreSqlContainer["start"]>>;
    let database: ReturnType<typeof createDatabase>;
    let app: INestApplication;
    let paymentsService: PaymentsService;

    let studentId: string;
    let enrolmentId: string;
    let paymentId1: string;
    let paymentId2: string;

    const adminPrincipal: AuthPrincipal = {
      id: "admin-2e-1",
      role: "admin",
      twoFactorEnabled: true,
      suspended: false,
      emailVerified: true,
    };
    const mentorPrincipal: AuthPrincipal = {
      id: "mentor-2e-1",
      role: "mentor",
      twoFactorEnabled: false,
      suspended: false,
      emailVerified: true,
    };
    const studentPrincipal: AuthPrincipal = {
      id: "student-2e-1",
      role: "student",
      twoFactorEnabled: false,
      suspended: false,
      emailVerified: true,
    };

    const principals: Record<string, AuthPrincipal> = {
      admin: adminPrincipal,
      mentor: mentorPrincipal,
      student: studentPrincipal,
    };

    beforeAll(async () => {
      container = await new PostgreSqlContainer("postgres:18-alpine").start();
      database = createDatabase(container.getConnectionUri());
      await migrate(database.db, {
        migrationsFolder: path.resolve(process.cwd(), "packages/db/migrations"),
      });
      await seedAcademicCatalogue(database.db);

      await database.db.insert(users).values([
        {
          id: adminPrincipal.id,
          name: "Dr. Admin",
          email: "admin-2e@example.com",
          emailVerified: true,
          role: "admin",
        },
        {
          id: mentorPrincipal.id,
          name: "Dr. Mentor",
          email: "mentor-2e@example.com",
          emailVerified: true,
          role: "mentor",
        },
        {
          id: studentPrincipal.id,
          name: "Priya Sharma",
          email: "priya-2e@example.com",
          emailVerified: true,
          role: "student",
        },
      ]);

      const [stu] = await database.db
        .insert(students)
        .values({
          studentCode: "ISC-2026-0041",
          userId: studentPrincipal.id,
          fullName: "Priya Sharma",
          email: "priya-2e@example.com",
          source: "direct",
        })
        .returning();
      if (!stu) throw new Error("Failed to seed student");
      studentId = stu.id;

      const [prog] = await database.db
        .select()
        .from(programmes)
        .where(eq(programmes.slug, "phd-crest"))
        .limit(1);
      if (!prog) throw new Error("Missing phd-crest programme");

      const [enrol] = await database.db
        .insert(enrolments)
        .values({
          studentId,
          programmeId: prog.id,
          programmeType: "phd",
          mentorId: mentorPrincipal.id,
          paymentPlan: "50-50",
          status: "active",
        })
        .returning();
      if (!enrol) throw new Error("Failed to seed enrolment");
      enrolmentId = enrol.id;

      const [p1, p2] = await database.db
        .insert(paymentRecords)
        .values([
          {
            enrolmentId,
            studentId,
            instalmentNo: 1,
            amountDue: 77500,
            dueDate: "2026-10-12",
            status: "pending",
          },
          {
            enrolmentId,
            studentId,
            instalmentNo: 2,
            amountDue: 77500,
            dueDate: "2020-01-01",
            status: "pending",
          },
        ])
        .returning({ id: paymentRecords.id });
      if (!p1 || !p2) throw new Error("Failed to seed payments");
      paymentId1 = p1.id;
      paymentId2 = p2.id;

      const mockPgBoss = {
        registerCron: async () => undefined,
      } as unknown as PgBossService;

      const moduleRef = await Test.createTestingModule({
        controllers: [
          PaymentsController,
          NotificationsController,
          AssessmentsController,
          DashboardController,
          AdminUsersController,
          AuditController,
        ],
        providers: [
          { provide: AUTH_DATABASE, useValue: database.db as Database },
          { provide: PgBossService, useValue: mockPgBoss },
          AuditRepository,
          AuditService,
          PaymentsRepository,
          PaymentsService,
          NotificationsRepository,
          NotificationsService,
          AssessmentsRepository,
          AssessmentsService,
          DashboardService,
          AdminUsersService,
          { provide: APP_GUARD, useClass: RolesGuard },
        ],
      }).compile();

      app = moduleRef.createNestApplication();
      app.use(
        (
          req: AuthenticatedRequest & { headers: Record<string, string> },
          _res: unknown,
          next: () => void,
        ) => {
          const who = req.headers["x-test-principal"] ?? "admin";
          req.authPrincipal = principals[who] ?? adminPrincipal;
          next();
        },
      );
      await app.init();
      paymentsService = moduleRef.get(PaymentsService);
    }, 60_000);

    afterAll(async () => {
      if (app) await app.close();
      if (database) await database.close();
      if (container) await container.stop();
    });

    it("enforces admin-only payments, generates invoice numbers, and marks overdue via cron", async () => {
      const mentorDenied = await request(app.getHttpServer())
        .get("/payments")
        .set("x-test-principal", "mentor");
      expect(mentorDenied.status).toBe(403);

      const recordRes = await request(app.getHttpServer())
        .post(`/payments/${paymentId1}/record`)
        .set("x-test-principal", "admin")
        .send({
          amountPaid: 77500,
          paymentMode: "upi",
          notes: "UPI ref 123",
        });
      expect(recordRes.status).toBe(201);
      expect((recordRes.body as { status: string }).status).toBe("paid");
      expect((recordRes.body as { invoiceNo: string }).invoiceNo).toMatch(
        /^INV-\d{4}-0041-A$/,
      );

      const overdueCount = await paymentsService.markOverduePayments();
      expect(overdueCount).toBe(1);

      const overview = await request(app.getHttpServer())
        .get("/payments")
        .set("x-test-principal", "admin");
      expect(overview.status).toBe(200);
      const body = overview.body as {
        kpis: { overdueCount: number; receivedQuarterInr: number };
        records: Array<{ id: string; status: string }>;
      };
      expect(body.kpis.overdueCount).toBe(1);
      expect(body.records.find((r) => r.id === paymentId2)?.status).toBe(
        "overdue",
      );
    });

    it("supports manual notifications with recipient preview and student read-state", async () => {
      const preview = await request(app.getHttpServer())
        .post("/notifications/preview")
        .set("x-test-principal", "admin")
        .send({ target: "all_active" });
      expect(preview.status).toBe(201);
      expect((preview.body as { count: number }).count).toBe(1);

      const send = await request(app.getHttpServer())
        .post("/notifications/manual")
        .set("x-test-principal", "admin")
        .send({
          target: "all_active",
          title: "Welcome to Cohort",
          body: "Please review your schedule.",
        });
      expect(send.status).toBe(201);
      expect((send.body as { sentCount: number }).sentCount).toBe(1);

      const studentNotifs = await request(app.getHttpServer())
        .get("/notifications")
        .set("x-test-principal", "student");
      expect(studentNotifs.status).toBe(200);
      const items = (
        studentNotifs.body as {
          items: Array<{ id: string; adminOnly: boolean }>;
        }
      ).items;
      expect(items.every((i) => !i.adminOnly)).toBe(true);
      const firstId = items[0]?.id;
      if (!firstId) throw new Error("Expected student notification");

      const markRead = await request(app.getHttpServer())
        .post(`/notifications/${firstId}/read`)
        .set("x-test-principal", "student");
      expect(markRead.status).toBe(201);
    });

    it("supports Threshold 1 / Threshold 2 submission, admin review, and Dashboard Home", async () => {
      const submit = await request(app.getHttpServer())
        .post("/assessments")
        .set("x-test-principal", "mentor")
        .send({
          enrolmentId,
          threshold: "t1",
          submissionSummary: "Completed literature review and research gap.",
        });
      expect(submit.status).toBe(201);
      const reviewId = (submit.body as { id: string }).id;

      const review = await request(app.getHttpServer())
        .post(`/assessments/${reviewId}/review`)
        .set("x-test-principal", "admin")
        .send({
          status: "approved",
          score: 90,
          reviewerNotes: "Ready for next threshold.",
        });
      expect(review.status).toBe(201);
      expect((review.body as { status: string }).status).toBe("approved");

      const dash = await request(app.getHttpServer())
        .get("/dashboard/home")
        .set("x-test-principal", "admin");
      expect(dash.status).toBe(200);
      expect(
        (dash.body as { kpis: { activeEnrolments: number } }).kpis
          .activeEnrolments,
      ).toBe(1);
    });

    it("provisions users, suspends with session revocation, and resets TOTP in AdminUsersModule", async () => {
      const provision = await request(app.getHttpServer())
        .post("/admin/users")
        .set("x-test-principal", "admin")
        .send({
          name: "New Mentor",
          email: "new-mentor-2e@example.com",
          role: "mentor",
        });
      expect(provision.status).toBe(201);
      const provBody = provision.body as {
        user: { id: string; role: string };
        temporaryPassword: string;
      };
      expect(provBody.temporaryPassword.length).toBeGreaterThanOrEqual(8);

      await database.db.insert(authSessions).values({
        id: "sess-2e-revoke",
        expiresAt: new Date(Date.now() + 86400_000),
        token: "tok-2e-revoke",
        createdAt: new Date(),
        updatedAt: new Date(),
        userId: provBody.user.id,
      });

      const suspend = await request(app.getHttpServer())
        .patch(`/admin/users/${provBody.user.id}/status`)
        .set("x-test-principal", "admin")
        .send({ suspended: true });
      expect(suspend.status).toBe(200);
      expect((suspend.body as { suspended: boolean }).suspended).toBe(true);

      const remainingSessions = await database.db
        .select()
        .from(authSessions)
        .where(eq(authSessions.userId, provBody.user.id));
      expect(remainingSessions).toHaveLength(0);

      const resetTotp = await request(app.getHttpServer())
        .post(`/admin/users/${provBody.user.id}/reset-totp`)
        .set("x-test-principal", "admin");
      expect(resetTotp.status).toBe(201);
      expect(
        (resetTotp.body as { twoFactorEnabled: boolean }).twoFactorEnabled,
      ).toBe(false);
    });
  },
);
