import { execFileSync } from "node:child_process";
import path from "node:path";
import {
  auditLogs,
  createDatabase,
  type Database,
  enrolments,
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
import { AuditRepository } from "../auth/audit/audit.repository.js";
import { AuditService } from "../auth/audit/audit.service.js";
import type {
  AuthenticatedRequest,
  AuthPrincipal,
} from "../auth/auth.types.js";
import { AUTH_DATABASE } from "../auth/database.token.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import { ProgrammesController } from "../programmes/programmes.controller.js";
import { ProgrammesRepository } from "../programmes/programmes.repository.js";
import { ProgrammesService } from "../programmes/programmes.service.js";
import { CohortsController } from "./cohorts.controller.js";
import { CohortsRepository } from "./cohorts.repository.js";
import { CohortsService } from "./cohorts.service.js";

function dockerAvailable() {
  try {
    execFileSync("docker", ["info"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

describe.runIf(dockerAvailable())(
  "Programmes & Cohorts integration (PostgreSQL 18)",
  () => {
    let container: Awaited<ReturnType<PostgreSqlContainer["start"]>>;
    let database: ReturnType<typeof createDatabase>;
    let app: INestApplication;
    let activePrincipal: AuthPrincipal = {
      id: "admin-test-1",
      role: "admin",
      twoFactorEnabled: true,
      suspended: false,
      emailVerified: true,
    };

    beforeAll(async () => {
      container = await new PostgreSqlContainer("postgres:18-alpine")
        .withDatabase("islms_test")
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
          id: "admin-test-1",
          name: "Test Admin",
          email: "admin-test@incepto.local",
          role: "admin",
          emailVerified: true,
          twoFactorEnabled: true,
        },
        {
          id: "mentor-test-1",
          name: "Dr. Pavitra",
          email: "mentor-test@incepto.local",
          role: "mentor",
          emailVerified: true,
        },
      ]);

      const moduleRef = await Test.createTestingModule({
        controllers: [ProgrammesController, CohortsController],
        providers: [
          {
            provide: AUTH_DATABASE,
            useValue: database.db satisfies Database,
          },
          AuditRepository,
          AuditService,
          ProgrammesRepository,
          ProgrammesService,
          CohortsRepository,
          CohortsService,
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

      app = moduleRef.createNestApplication();
      await app.init();
    }, 120_000);

    afterAll(async () => {
      await app?.close();
      await database?.close();
      await container?.stop();
    });

    it("lists all 6 canonical PhD and DBA programmes with phases", async () => {
      const response = await request(app.getHttpServer())
        .get("/programmes")
        .expect(200);

      expect(response.body.programmes).toHaveLength(6);
      const slugs = response.body.programmes.map(
        (p: { slug: string }) => p.slug,
      );
      expect(slugs).toEqual([
        "phd-rise",
        "phd-climb",
        "phd-crest",
        "phd-soar",
        "dba-focus",
        "dba-comprehensive",
      ]);
    });

    it("creates a cohort, prevents duplicates, bulk assigns mentor, exports CSV, and records audit logs", async () => {
      const createRes = await request(app.getHttpServer())
        .post("/cohorts")
        .send({
          season: "autumn",
          year: 2027,
          programmeId: null,
          capacity: 1,
        })
        .expect(201);

      expect(createRes.body.name).toBe("Autumn 2027");
      expect(createRes.body.startsAt).toBe("2027-10-01");
      expect(createRes.body.endsAt).toBe("2027-12-31");

      const cohortId = createRes.body.id as string;

      // Duplicate season+year+programme rejected
      await request(app.getHttpServer())
        .post("/cohorts")
        .send({
          season: "autumn",
          year: 2027,
          programmeId: null,
        })
        .expect(409);

      // Enrol a student to test capacityWarning + bulk mentor assignment + CSV export
      const progs = await request(app.getHttpServer())
        .get("/programmes/phd-crest")
        .expect(200);

      const [student] = await database.db
        .insert(students)
        .values({
          studentCode: "ISC-2027-0001",
          fullName: "Priya Sharma",
          email: "priya@incepto.local",
          source: "direct",
        })
        .returning();

      await database.db.insert(enrolments).values({
        studentId: student?.id ?? "",
        programmeId: progs.body.id as string,
        cohortId,
        programmeType: "phd",
        paymentPlan: "full",
        status: "active",
      });

      const listRes = await request(app.getHttpServer())
        .get("/cohorts")
        .expect(200);
      expect(listRes.body.cohorts[0]?.capacityWarning).toBe(true);
      expect(listRes.body.cohorts[0]?.studentCount).toBe(1);

      const assignRes = await request(app.getHttpServer())
        .post(`/cohorts/${cohortId}/assign-mentor`)
        .send({ mentorId: "mentor-test-1" })
        .expect(201);
      expect(assignRes.body.updatedEnrolments).toBe(1);

      const csvRes = await request(app.getHttpServer())
        .get(`/cohorts/${cohortId}/export`)
        .expect(200);
      expect(csvRes.headers["x-content-type-options"]).toBe("nosniff");
      expect(csvRes.text).toContain("ISC-2027-0001");
      expect(csvRes.text).toContain("Priya Sharma");
      expect(csvRes.text).toContain("Dr. Pavitra");

      const logs = await database.db
        .select()
        .from(auditLogs)
        .where(eq(auditLogs.targetId, cohortId));
      const actions = logs.map((l) => l.action);
      expect(actions).toContain("cohort.created");
      expect(actions).toContain("cohort.mentor_bulk_assigned");
      expect(actions).toContain("cohort.csv_exported");
    });

    it("denies cohort mutations for mentor and student roles", async () => {
      activePrincipal = {
        id: "mentor-test-1",
        role: "mentor",
        twoFactorEnabled: false,
        suspended: false,
        emailVerified: true,
      };
      await request(app.getHttpServer())
        .post("/cohorts")
        .send({ season: "winter", year: 2028 })
        .expect(403);

      activePrincipal = {
        id: "student-test-1",
        role: "student",
        twoFactorEnabled: false,
        suspended: false,
        emailVerified: true,
      };
      await request(app.getHttpServer()).get("/programmes").expect(403);
    });
  },
);
