import { execFileSync } from "node:child_process";
import path from "node:path";
import { createDatabase, leadEmailOtps, leadInquiries } from "@incepto/db";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AUTH_DATABASE } from "../auth/database.token.js";
import { TURNSTILE_PORT } from "../auth/ports/turnstile.port.js";
import { PgBossService } from "../pg-boss/pg-boss.service.js";
import { LeadsController } from "./controllers/leads.controller.js";
import { GOOGLE_ID_TOKEN_PORT } from "./ports/google-id-token.port.js";
import {
  GOOGLE_SHEETS_PORT,
  type LeadInquirySheetPayload,
} from "./ports/google-sheets.port.js";
import { LEAD_EMAIL_PORT } from "./ports/lead-email.port.js";
import { LeadsRepository } from "./repositories/leads.repository.js";
import {
  LEADS_DEV_OTP_BYPASS,
  LEADS_TOKEN_SERVICE,
  LeadsService,
} from "./services/leads.service.js";
import { LeadsTokenService } from "./services/leads-token.service.js";

function dockerAvailable() {
  try {
    execFileSync("docker", ["info"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

describe.runIf(dockerAvailable())(
  "Leads module integration (PostgreSQL 18)",
  () => {
    let container: Awaited<ReturnType<PostgreSqlContainer["start"]>>;
    let database: ReturnType<typeof createDatabase>;
    let app: INestApplication;
    const sentOtps = new Map<string, string>();
    const sheetRows = new Map<number, LeadInquirySheetPayload>();
    let nextRow = 2;
    let turnstileAllow = true;

    beforeAll(async () => {
      container = await new PostgreSqlContainer("postgres:18-alpine")
        .withDatabase("islms_leads_test")
        .withUsername("islms")
        .withPassword("islms_test")
        .start();

      database = createDatabase(container.getConnectionUri());
      await migrate(database.db, {
        migrationsFolder: path.resolve(process.cwd(), "packages/db/migrations"),
      });

      const moduleRef = await Test.createTestingModule({
        controllers: [LeadsController],
        providers: [
          { provide: AUTH_DATABASE, useValue: database.db },
          {
            provide: TURNSTILE_PORT,
            useValue: {
              verify: async () => turnstileAllow,
            },
          },
          {
            provide: GOOGLE_ID_TOKEN_PORT,
            useValue: {
              verify: async (idToken: string) => {
                if (idToken === "valid-google-token") {
                  return {
                    email: "ananya.google@example.com",
                    fullName: "Ananya Rao",
                  };
                }
                throw new Error("Invalid token");
              },
            },
          },
          {
            provide: LEAD_EMAIL_PORT,
            useValue: {
              sendOtp: async (input: { email: string; code: string }) => {
                sentOtps.set(input.email, input.code);
                return { deliveryMode: "dev_console" as const };
              },
            },
          },
          {
            provide: GOOGLE_SHEETS_PORT,
            useValue: {
              upsertLeadRow: async (inquiry: LeadInquirySheetPayload) => {
                const rowNumber = inquiry.sheetRowNumber ?? nextRow++;
                sheetRows.set(rowNumber, {
                  ...inquiry,
                  sheetRowNumber: rowNumber,
                });
                return { status: "synced" as const, rowNumber };
              },
            },
          },
          {
            provide: LEADS_TOKEN_SERVICE,
            useValue: new LeadsTokenService(
              "integration-test-secret-with-at-least-32-chars",
            ),
          },
          { provide: LEADS_DEV_OTP_BYPASS, useValue: false },
          {
            provide: PgBossService,
            useValue: {
              registerWorker: async () => {},
              enqueue: async () => false,
            },
          },
          LeadsRepository,
          LeadsService,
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

    it("handles OTP verification, Part 1 create, Part 2 in-place Sheet update, and repeat-email prefill", async () => {
      const server = app.getHttpServer();
      const email = "vikram@example.com";

      const reqRes = await request(server)
        .post("/leads/otp/request")
        .send({ email, turnstileToken: "ok" })
        .expect(201);
      expect(reqRes.body.sent).toBe(true);

      const code = sentOtps.get(email);
      expect(code).toMatch(/^\d{6}$/);

      // Wrong code increments attempt count
      await request(server)
        .post("/leads/otp/verify")
        .send({ email, code: "000000" })
        .expect(401);

      const [otpRowAfterFail] = await database.db
        .select()
        .from(leadEmailOtps)
        .where(eq(leadEmailOtps.email, email))
        .limit(1);
      expect(otpRowAfterFail?.attempts).toBe(1);

      const verifyRes = await request(server)
        .post("/leads/otp/verify")
        .send({ email, code })
        .expect(201);
      expect(verifyRes.body.verified).toBe(true);
      expect(verifyRes.body.prefill).toEqual({ fullName: null, phone: null });

      const part1Res = await request(server)
        .post("/leads/part1")
        .send({
          verificationToken: verifyRes.body.verificationToken,
          fullName: "Vikram Iyer",
          phone: "+91 98765-43210",
          phdJourney: "Shortlisting",
          fieldOfInterest: "Other",
          fieldOfInterestOther: "Public Policy",
          consentAccepted: true,
        })
        .expect(201);
      const inquiryId = part1Res.body.inquiryId as string;
      const leadToken = part1Res.body.leadToken as string;
      expect(sheetRows.size).toBe(1);
      expect(sheetRows.get(2)?.fullName).toBe("Vikram Iyer");
      expect(sheetRows.get(2)?.phone).toBe("9876543210");

      // Cross-inquiry IDOR attempt must fail
      await request(server)
        .patch("/leads/99999999-9999-4999-8999-999999999999/part2")
        .send({
          leadToken,
          priorActions: [],
          discoveryCallInterest: "Yes, Definitely",
          referralSource: "Linkedin",
        })
        .expect(403);

      // Completing Part 2 updates the exact same Sheet row (row 2, still 1 total row)
      await request(server)
        .patch(`/leads/${inquiryId}/part2`)
        .send({
          leadToken,
          priorActions: [
            "Started reading in my area of interest",
            "Drafted a research idea or proposal outline",
          ],
          discoveryCallInterest: "Yes, Definitely",
          referralSource: "Linkedin",
        })
        .expect(200);

      expect(sheetRows.size).toBe(1);
      expect(sheetRows.get(2)?.referralSource).toBe("Linkedin");
      expect(sheetRows.get(2)?.discoveryCallInterest).toBe("Yes, Definitely");

      const [dbRow] = await database.db
        .select()
        .from(leadInquiries)
        .where(eq(leadInquiries.id, inquiryId))
        .limit(1);
      expect(dbRow?.part2Completed).toBe(true);
      expect(dbRow?.sheetRowNumber).toBe(2);
      expect(dbRow?.sheetSyncStatus).toBe("synced");

      // Repeat verification pre-fills Name & Phone from prior inquiry
      await request(server)
        .post("/leads/otp/request")
        .send({ email, turnstileToken: "ok" })
        .expect(201);
      const secondVerify = await request(server)
        .post("/leads/otp/verify")
        .send({ email, code: sentOtps.get(email) })
        .expect(201);
      expect(secondVerify.body.prefill).toEqual({
        fullName: "Vikram Iyer",
        phone: "9876543210",
      });
    });

    it("verifies Google token and enforces Turnstile and honeypot guards", async () => {
      const server = app.getHttpServer();

      const googleRes = await request(server)
        .post("/leads/verify-google")
        .send({ idToken: "valid-google-token", turnstileToken: "ok" })
        .expect(201);
      expect(googleRes.body.email).toBe("ananya.google@example.com");
      expect(googleRes.body.prefill.fullName).toBe("Ananya Rao");

      // Honeypot rejected
      await request(server)
        .post("/leads/otp/request")
        .send({
          email: "bot@example.com",
          turnstileToken: "ok",
          websiteHoneypot: "https://spam.example",
        })
        .expect(400);

      // Turnstile failure rejected
      turnstileAllow = false;
      try {
        await request(server)
          .post("/leads/otp/request")
          .send({ email: "blocked@example.com", turnstileToken: "bad" })
          .expect(403);
      } finally {
        turnstileAllow = true;
      }
    });
  },
);
