import { ForbiddenException, UnauthorizedException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { TurnstilePort } from "../../auth/ports/turnstile.port.js";
import type { PgBossService } from "../../pg-boss/pg-boss.service.js";
import type { GoogleIdTokenPort } from "../ports/google-id-token.port.js";
import type { GoogleSheetsPort } from "../ports/google-sheets.port.js";
import type { LeadEmailPort } from "../ports/lead-email.port.js";
import type {
  LeadInquiryRecord,
  LeadOtpRecord,
  LeadsRepository,
} from "../repositories/leads.repository.js";
import { LeadsService } from "./leads.service.js";
import { LeadsTokenService } from "./leads-token.service.js";

function createHarness(options?: {
  turnstileOk?: boolean;
  devOtpBypass?: boolean;
  enqueueResult?: boolean;
}) {
  let lastOtpRecord: LeadOtpRecord | null = null;
  let lastSentCode = "";
  let savedInquiry: LeadInquiryRecord | null = null;

  const repository = {
    createOtp: vi.fn(async (input) => {
      lastOtpRecord = {
        id: "otp-1",
        email: input.email,
        codeHash: input.codeHash,
        codeSalt: input.codeSalt,
        attempts: 0,
        maxAttempts: 5,
        expiresAt: input.expiresAt,
        consumedAt: null,
        ipAddress: input.ipAddress ?? null,
        createdAt: new Date(),
      };
      return lastOtpRecord;
    }),
    findLatestActiveOtp: vi.fn(async () => lastOtpRecord),
    incrementOtpAttempts: vi.fn(async () => {
      if (lastOtpRecord) {
        lastOtpRecord.attempts += 1;
      }
    }),
    consumeOtp: vi.fn(async () => {
      if (lastOtpRecord) {
        lastOtpRecord.consumedAt = new Date();
      }
    }),
    findLatestPrefillByEmail: vi.fn(async () => ({
      fullName: "Returning Scholar",
      phone: "9876543210",
    })),
    createInquiryPart1: vi.fn(async (input) => {
      savedInquiry = {
        id: "22222222-2222-4222-8222-222222222222",
        email: input.email,
        emailVerifiedVia: input.emailVerifiedVia,
        fullName: input.fullName,
        phone: input.phone,
        consentAccepted: true,
        consentAcceptedAt: new Date(),
        phdJourney: input.phdJourney ?? null,
        researchEnergizer: input.researchEnergizer ?? null,
        doctoralPull: input.doctoralPull ?? null,
        fieldOfInterest: input.fieldOfInterest ?? null,
        fieldOfInterestOther: input.fieldOfInterestOther ?? null,
        priorActions: [],
        planProblemReaction: null,
        consistentEffortDriver: null,
        academicPerformance: null,
        professionalSituation: null,
        fundingPlan: null,
        startTimeline: null,
        mentoringFit: null,
        discoveryCallInterest: null,
        referralSource: null,
        part2Completed: false,
        part2CompletedAt: null,
        sheetRowNumber: null,
        sheetSyncStatus: "pending",
        sheetSyncError: null,
        sheetSyncedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      return savedInquiry;
    }),
    updateInquiryPart2: vi.fn(async (input) => {
      if (!savedInquiry || savedInquiry.id !== input.id) {
        return null;
      }
      savedInquiry = {
        ...savedInquiry,
        priorActions: input.priorActions,
        discoveryCallInterest: input.discoveryCallInterest,
        referralSource: input.referralSource,
        part2Completed: true,
        part2CompletedAt: new Date(),
        updatedAt: new Date(),
      };
      return savedInquiry;
    }),
    withInquirySyncLock: vi.fn(async (_id, fn) => {
      if (!savedInquiry) {
        return;
      }
      const res = await fn({
        id: savedInquiry.id,
        email: savedInquiry.email,
        fullName: savedInquiry.fullName,
        phone: savedInquiry.phone,
        phdJourney: savedInquiry.phdJourney,
        researchEnergizer: savedInquiry.researchEnergizer,
        doctoralPull: savedInquiry.doctoralPull,
        fieldOfInterest: savedInquiry.fieldOfInterest,
        fieldOfInterestOther: savedInquiry.fieldOfInterestOther,
        priorActions: savedInquiry.priorActions,
        planProblemReaction: savedInquiry.planProblemReaction,
        consistentEffortDriver: savedInquiry.consistentEffortDriver,
        academicPerformance: savedInquiry.academicPerformance,
        professionalSituation: savedInquiry.professionalSituation,
        fundingPlan: savedInquiry.fundingPlan,
        startTimeline: savedInquiry.startTimeline,
        mentoringFit: savedInquiry.mentoringFit,
        discoveryCallInterest: savedInquiry.discoveryCallInterest,
        referralSource: savedInquiry.referralSource,
        sheetRowNumber: savedInquiry.sheetRowNumber,
        createdAt: savedInquiry.createdAt,
      });
      savedInquiry = {
        ...savedInquiry,
        sheetRowNumber: res.rowNumber,
        sheetSyncStatus: res.status,
      };
    }),
  } as unknown as LeadsRepository;

  const turnstile: TurnstilePort = {
    verify: vi.fn(async () => options?.turnstileOk ?? true),
  };
  const googleTokens: GoogleIdTokenPort = {
    verify: vi.fn(async () => ({
      email: "google.user@example.com",
      fullName: "Google Scholar",
    })),
  };
  const leadEmail: LeadEmailPort = {
    sendOtp: vi.fn(async (input) => {
      lastSentCode = input.code;
      return { deliveryMode: "dev_console" as const };
    }),
  };
  const googleSheets: GoogleSheetsPort = {
    upsertLeadRow: vi.fn(async (inquiry) => ({
      status: "synced" as const,
      rowNumber: inquiry.sheetRowNumber ?? 4,
    })),
  };
  const tokenService = new LeadsTokenService(
    "test-secret-with-at-least-32-characters-long",
  );
  const pgBoss = {
    registerWorker: vi.fn(async () => {}),
    enqueue: vi.fn(async () => options?.enqueueResult ?? false),
  } as unknown as PgBossService;

  const service = new LeadsService(
    repository,
    turnstile,
    googleTokens,
    leadEmail,
    googleSheets,
    tokenService,
    pgBoss,
    options?.devOtpBypass ?? false,
  );

  return {
    service,
    repository,
    googleSheets,
    pgBoss,
    getSentCode: () => lastSentCode,
    getSavedInquiry: () => savedInquiry,
  };
}

describe("LeadsService", () => {
  it("completes OTP verification, tracks invalid attempts, and updates same Sheet row on Part 2", async () => {
    const h = createHarness();
    const otpReq = await h.service.requestOtp({
      email: "scholar@example.com",
      turnstileToken: "ok",
    });
    expect(otpReq.sent).toBe(true);
    expect(h.getSentCode()).toMatch(/^\d{6}$/);

    await expect(
      h.service.verifyOtp({ email: "scholar@example.com", code: "111111" }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(h.repository.incrementOtpAttempts).toHaveBeenCalledTimes(1);

    const verified = await h.service.verifyOtp({
      email: "scholar@example.com",
      code: h.getSentCode(),
    });
    expect(verified.verifiedVia).toBe("otp");
    expect(verified.prefill.fullName).toBe("Returning Scholar");

    const part1 = await h.service.submitPart1({
      verificationToken: verified.verificationToken,
      fullName: "Scholar One",
      phone: "9876543210",
      phdJourney: "Shortlisting",
      consentAccepted: true,
    });
    expect(part1.part2Completed).toBe(false);
    expect(h.getSavedInquiry()?.sheetRowNumber).toBe(4);

    // Wrong inquiry ID rejected with ForbiddenException (anti-IDOR)
    await expect(
      h.service.submitPart2("99999999-9999-4999-8999-999999999999", {
        leadToken: part1.leadToken,
        priorActions: [],
        discoveryCallInterest: "Yes, Definitely",
        referralSource: "Linkedin",
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    const part2 = await h.service.submitPart2(part1.inquiryId, {
      leadToken: part1.leadToken,
      priorActions: ["Started reading in my area of interest"],
      discoveryCallInterest: "Yes, Definitely",
      referralSource: "Linkedin",
    });
    expect(part2.part2Completed).toBe(true);
    expect(h.googleSheets.upsertLeadRow).toHaveBeenCalledTimes(2);
    expect(h.getSavedInquiry()?.sheetRowNumber).toBe(4);
  });

  it("verifies Google Sign-In identity and rejects Turnstile failures or honeypots", async () => {
    const blockedTurnstile = createHarness({ turnstileOk: false });
    await expect(
      blockedTurnstile.service.requestOtp({
        email: "bot@example.com",
        turnstileToken: "bad",
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    const h = createHarness();
    await expect(
      h.service.verifyGoogle({
        idToken: "jwt-token",
        turnstileToken: "",
        websiteHoneypot: "spam",
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);

    const verified = await h.service.verifyGoogle({
      idToken: "jwt-token",
      turnstileToken: "ok",
    });
    expect(verified.email).toBe("google.user@example.com");
    expect(verified.prefill.fullName).toBe("Google Scholar");
    expect(verified.prefill.phone).toBe("9876543210");
  });
});
