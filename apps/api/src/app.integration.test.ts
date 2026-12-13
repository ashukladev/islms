import { execFileSync } from "node:child_process";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { HealthModule } from "./modules/health/health.module.js";

function dockerAvailable() {
  try {
    execFileSync("docker", ["info"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

describe("API integration scaffold", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [HealthModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it("returns 404 for an unfinished admin route", async () => {
    await request(app.getHttpServer()).get("/admin").expect(404);
  });

  it("returns the lightweight health response", async () => {
    await request(app.getHttpServer())
      .get("/health")
      .expect(200, { status: "ok" });
  });

  it.runIf(dockerAvailable())(
    "starts PostgreSQL 18 with Testcontainers",
    async () => {
      const container = await new PostgreSqlContainer("postgres:18-alpine")
        .withDatabase("islms_test")
        .withUsername("islms")
        .withPassword("islms_test")
        .start();

      try {
        expect(container.getConnectionUri()).toMatch(/^postgres(?:ql)?:\/\//);
        expect(container.getMappedPort(5432)).toBeGreaterThan(0);
      } finally {
        await container.stop();
      }
    },
    120_000,
  );
});
