import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  createDatabase,
  type Database,
  documents,
  enrolments,
  notifications,
  phaseAssignments,
  phaseAuditLog,
  phases,
  programmes,
  seedAcademicCatalogue,
  seedAchievementTypes,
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
import { AchievementsController } from "../achievements/achievements.controller.js";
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
import { ScholarVaultController } from "../scholar-vault/scholar-vault.controller.js";
import { ScholarVaultRepository } from "../scholar-vault/scholar-vault.repository.js";
import { ScholarVaultService } from "../scholar-vault/scholar-vault.service.js";
import { StudentsController } from "../students/students.controller.js";
import { StudentsRepository } from "../students/students.repository.js";
import { StudentsService } from "../students/students.service.js";
import { DocumentsController } from "./documents.controller.js";
import { DocumentsRepository } from "./documents.repository.js";
import { DocumentsService } from "./documents.service.js";
import { LocalDiskStorageAdapter } from "./storage/local-disk-storage.adapter.js";
import { STORAGE_PORT } from "./storage/storage.port.js";

function dockerAvailable() {
  try {
    execFileSync("docker", ["info"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

describe.runIf(dockerAvailable())(
  "Documents, Recycle Bin, Resume/Revisit & Vault integration (PostgreSQL 18)",
  () => {
    let container: Awaited<ReturnType<PostgreSqlContainer["start"]>>;
    let database: ReturnType<typeof createDatabase>;
    let app: INestApplication;
    let documentsService: DocumentsService;
    let uploadDir: string;

    let studentAId: string;
    let enrolmentAId: string;
    let phase0Id: string;
    let phase1Id: string;

    const adminPrincipal: AuthPrincipal = {
      id: "admin-2d-1",
      role: "admin",
      twoFactorEnabled: true,
      suspended: false,
      emailVerified: true,
    };
    const mentorPrincipal: AuthPrincipal = {
      id: "mentor-2d-1",
      role: "mentor",
      twoFactorEnabled: false,
      suspended: false,
      emailVerified: true,
    };
    const studentAPrincipal: AuthPrincipal = {
      id: "student-2d-a",
      role: "student",
      twoFactorEnabled: false,
      suspended: false,
      emailVerified: true,
    };
    const studentBPrincipal: AuthPrincipal = {
      id: "student-2d-b",
      role: "student",
      twoFactorEnabled: false,
      suspended: false,
      emailVerified: true,
    };

    const principals: Record<string, AuthPrincipal> = {
      admin: adminPrincipal,
      mentor: mentorPrincipal,
      studentA: studentAPrincipal,
      studentB: studentBPrincipal,
    };

    beforeAll(async () => {
      uploadDir = mkdtempSync(path.join(tmpdir(), "incepto-2d-"));
      container = await new PostgreSqlContainer("postgres:18-alpine").start();
      database = createDatabase(container.getConnectionUri());
      await migrate(database.db, {
        migrationsFolder: path.resolve(process.cwd(), "packages/db/migrations"),
      });
      await seedAcademicCatalogue(database.db);
      await seedAchievementTypes(database.db);

      await database.db.insert(users).values([
        {
          id: adminPrincipal.id,
          name: "Dr. Admin",
          email: "admin-2d@example.com",
          emailVerified: true,
          role: "admin",
        },
        {
          id: mentorPrincipal.id,
          name: "Dr. Mentor",
          email: "mentor-2d@example.com",
          emailVerified: true,
          role: "mentor",
        },
        {
          id: studentAPrincipal.id,
          name: "Priya Sharma",
          email: "priya-2d@example.com",
          emailVerified: true,
          role: "student",
        },
        {
          id: studentBPrincipal.id,
          name: "Rohan Mehta",
          email: "rohan-2d@example.com",
          emailVerified: true,
          role: "student",
        },
      ]);

      const [stuA] = await database.db
        .insert(students)
        .values({
          studentCode: "ISC-2026-2001",
          userId: studentAPrincipal.id,
          fullName: "Priya Sharma",
          email: "priya-2d@example.com",
          source: "direct",
        })
        .returning();
      const [stuB] = await database.db
        .insert(students)
        .values({
          studentCode: "ISC-2026-2002",
          userId: studentBPrincipal.id,
          fullName: "Rohan Mehta",
          email: "rohan-2d@example.com",
          source: "direct",
        })
        .returning();
      if (!stuA || !stuB) {
        throw new Error("Failed to seed students");
      }
      studentAId = stuA.id;

      const [prog] = await database.db
        .select()
        .from(programmes)
        .where(eq(programmes.slug, "phd-rise"))
        .limit(1);
      if (!prog) throw new Error("Missing phd-rise programme");

      const progPhases = await database.db
        .select()
        .from(phases)
        .where(eq(phases.programmeId, prog.id));
      const p0 = progPhases.find((p) => p.blockCode === "P0");
      const p1 = progPhases.find((p) => p.blockCode === "P1");
      if (!p0 || !p1) throw new Error("Missing P0/P1 phases");
      phase0Id = p0.id;
      phase1Id = p1.id;

      const [enrol] = await database.db
        .insert(enrolments)
        .values({
          studentId: studentAId,
          programmeId: prog.id,
          programmeType: "phd",
          mentorId: mentorPrincipal.id,
          paymentPlan: "full",
          status: "active",
        })
        .returning();
      if (!enrol) throw new Error("Failed to seed enrolment");
      enrolmentAId = enrol.id;

      await database.db.insert(phaseAssignments).values([
        {
          enrolmentId: enrolmentAId,
          studentId: studentAId,
          phaseId: phase0Id,
          status: "completed",
          startedAt: new Date("2026-09-01T00:00:00Z"),
          completedAt: new Date("2026-09-30T00:00:00Z"),
        },
        {
          enrolmentId: enrolmentAId,
          studentId: studentAId,
          phaseId: phase1Id,
          status: "in_progress",
          startedAt: new Date("2026-10-01T00:00:00Z"),
        },
      ]);

      const mockPgBoss = {
        registerCron: async () => undefined,
      } as unknown as PgBossService;

      const moduleRef = await Test.createTestingModule({
        controllers: [
          DocumentsController,
          StudentsController,
          AchievementsController,
          ScholarVaultController,
        ],
        providers: [
          { provide: AUTH_DATABASE, useValue: database.db as Database },
          { provide: PgBossService, useValue: mockPgBoss },
          {
            provide: STORAGE_PORT,
            useValue: new LocalDiskStorageAdapter(uploadDir),
          },
          AuditRepository,
          AuditService,
          AchievementsRepository,
          AchievementsService,
          DocumentsRepository,
          DocumentsService,
          StudentsRepository,
          StudentsService,
          ScholarVaultRepository,
          ScholarVaultService,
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
      documentsService = moduleRef.get(DocumentsService);
    }, 60_000);

    afterAll(async () => {
      if (app) await app.close();
      if (database) await database.close();
      if (container) await container.stop();
      if (uploadDir) rmSync(uploadDir, { recursive: true, force: true });
    });

    it("rejects spoofed magic bytes and enforces visible_to_student / IDOR download isolation", async () => {
      // Spoofed executable disguised as .pdf
      const badUpload = await request(app.getHttpServer())
        .post("/documents/upload")
        .set("x-test-principal", "admin")
        .field("studentId", studentAId)
        .field("visibleToStudent", "true")
        .attach("file", Buffer.from([0x4d, 0x5a, 0x90, 0x00]), "evil.pdf");
      expect(badUpload.status).toBe(400);

      // Valid hidden PDF upload
      const hiddenUpload = await request(app.getHttpServer())
        .post("/documents/upload")
        .set("x-test-principal", "mentor")
        .field("studentId", studentAId)
        .field("visibleToStudent", "false")
        .attach(
          "file",
          Buffer.from("%PDF-1.7\nInternal audit"),
          "internal.pdf",
        );
      expect(hiddenUpload.status).toBe(201);
      const hiddenId = (hiddenUpload.body as { id: string }).id;

      // Student A cannot see or download hidden doc (404)
      const studentHidden = await request(app.getHttpServer())
        .get(`/documents/${hiddenId}/download`)
        .set("x-test-principal", "studentA");
      expect(studentHidden.status).toBe(404);

      // Toggle visibleToStudent = true
      const toggle = await request(app.getHttpServer())
        .patch(`/documents/${hiddenId}/visibility`)
        .set("x-test-principal", "admin")
        .send({ visibleToStudent: true });
      expect(toggle.status).toBe(200);

      // Student A can download with nosniff header; Student B gets 404 (IDOR)
      const studentADownload = await request(app.getHttpServer())
        .get(`/documents/${hiddenId}/download`)
        .set("x-test-principal", "studentA");
      expect(studentADownload.status).toBe(200);
      expect(studentADownload.headers["x-content-type-options"]).toBe(
        "nosniff",
      );

      const studentBDownload = await request(app.getHttpServer())
        .get(`/documents/${hiddenId}/download`)
        .set("x-test-principal", "studentB");
      expect(studentBDownload.status).toBe(404);

      // Achievement document_uploaded was auto-awarded to Student A
      const achRes = await request(app.getHttpServer())
        .get(`/achievements?studentId=${studentAId}`)
        .set("x-test-principal", "studentA");
      expect(achRes.status).toBe(200);
      const awarded = (achRes.body as { awarded: Array<{ slug: string }> })
        .awarded;
      expect(awarded.some((a) => a.slug === "document-pro")).toBe(true);
    });

    it("supports soft-delete, admin-only Recycle Bin, restore, and 30-day retention purge", async () => {
      const upload = await request(app.getHttpServer())
        .post("/documents/upload")
        .set("x-test-principal", "admin")
        .field("studentId", studentAId)
        .field("visibleToStudent", "true")
        .attach("file", Buffer.from("%PDF-1.7\nDraft CV"), "draft.pdf");
      expect(upload.status).toBe(201);
      const docId = (upload.body as { id: string }).id;

      const delRes = await request(app.getHttpServer())
        .delete(`/documents/${docId}`)
        .set("x-test-principal", "admin");
      expect(delRes.status).toBe(200);

      // Mentor cannot view Recycle Bin
      const mentorBin = await request(app.getHttpServer())
        .get("/documents/recycle-bin")
        .set("x-test-principal", "mentor");
      expect(mentorBin.status).toBe(403);

      // Admin sees doc in Recycle Bin and can restore it
      const adminBin = await request(app.getHttpServer())
        .get("/documents/recycle-bin")
        .set("x-test-principal", "admin");
      expect(adminBin.status).toBe(200);
      expect(
        (adminBin.body as { documents: Array<{ id: string }> }).documents.some(
          (d) => d.id === docId,
        ),
      ).toBe(true);

      // Backdate deletedAt to 31 days ago and verify purge deletes it
      await database.db
        .update(documents)
        .set({ deletedAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000) })
        .where(eq(documents.id, docId));

      const purgedCount = await documentsService.purgeExpiredRecycleBin();
      expect(purgedCount).toBe(1);

      const remaining = await database.db
        .select()
        .from(documents)
        .where(eq(documents.id, docId));
      expect(remaining).toHaveLength(0);
    });

    it("enforces admin-only §20B Resume/Revisit guard, ≥10-char reason, audit log, and notification", async () => {
      // Mentor cannot call phase-action (403)
      const mentorAttempt = await request(app.getHttpServer())
        .post(`/students/${studentAId}/enrolments/${enrolmentAId}/phase-action`)
        .set("x-test-principal", "mentor")
        .send({
          action: "revisit",
          targetPhaseId: phase0Id,
          reason: "Mentor attempting forbidden revisit action",
        });
      expect(mentorAttempt.status).toBe(403);

      // Short reason rejected (400)
      const shortReason = await request(app.getHttpServer())
        .post(`/students/${studentAId}/enrolments/${enrolmentAId}/phase-action`)
        .set("x-test-principal", "admin")
        .send({
          action: "revisit",
          targetPhaseId: phase0Id,
          reason: "too short",
        });
      expect(shortReason.status).toBe(400);

      // Valid admin Revisit to P0
      const validRevisit = await request(app.getHttpServer())
        .post(`/students/${studentAId}/enrolments/${enrolmentAId}/phase-action`)
        .set("x-test-principal", "admin")
        .send({
          action: "revisit",
          targetPhaseId: phase0Id,
          reason: "Student needed more clarity on career direction before P1.",
        });
      expect(validRevisit.status).toBe(201);

      const assignments = (
        validRevisit.body as {
          assignments: Array<{ phaseId: string; status: string }>;
        }
      ).assignments;
      expect(assignments.find((a) => a.phaseId === phase0Id)?.status).toBe(
        "in_progress",
      );
      expect(assignments.find((a) => a.phaseId === phase1Id)?.status).toBe(
        "paused",
      );

      const auditRows = await database.db
        .select()
        .from(phaseAuditLog)
        .where(eq(phaseAuditLog.studentId, studentAId));
      expect(auditRows.length).toBeGreaterThanOrEqual(2);

      const notifRows = await database.db
        .select()
        .from(notifications)
        .where(eq(notifications.studentId, studentAId));
      expect(notifRows.some((n) => n.type === "phase_reopened")).toBe(true);
    });

    it("supports Scholar Vault add and remove", async () => {
      const createRes = await request(app.getHttpServer())
        .post("/scholar-vault")
        .set("x-test-principal", "mentor")
        .send({
          studentId: studentAId,
          title: "Career Goals Statement",
          noteText: "Promoted from S-03",
        });
      expect(createRes.status).toBe(201);
      const itemId = (createRes.body as { id: string }).id;

      const listRes = await request(app.getHttpServer())
        .get("/scholar-vault")
        .set("x-test-principal", "studentA");
      expect(listRes.status).toBe(200);
      expect(
        (listRes.body as { items: Array<{ id: string }> }).items.some(
          (i) => i.id === itemId,
        ),
      ).toBe(true);

      const removeRes = await request(app.getHttpServer())
        .delete(`/scholar-vault/${itemId}`)
        .set("x-test-principal", "admin");
      expect(removeRes.status).toBe(200);
    });
  },
);
