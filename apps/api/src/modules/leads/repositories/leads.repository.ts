import type {
  LeadEmailVerifiedVia,
  LeadSheetSyncStatus,
} from "@incepto/contracts";
import { type Database, leadEmailOtps, leadInquiries } from "@incepto/db";
import { Inject, Injectable } from "@nestjs/common";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { AUTH_DATABASE } from "../../auth/database.token.js";
import type { LeadInquirySheetPayload } from "../ports/google-sheets.port.js";

export type LeadOtpRecord = typeof leadEmailOtps.$inferSelect;
export type LeadInquiryRecord = typeof leadInquiries.$inferSelect;

@Injectable()
export class LeadsRepository {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  async createOtp(input: {
    email: string;
    codeHash: string;
    codeSalt: string;
    expiresAt: Date;
    ipAddress?: string | undefined;
  }): Promise<LeadOtpRecord> {
    const [row] = await this.db
      .insert(leadEmailOtps)
      .values({
        email: input.email,
        codeHash: input.codeHash,
        codeSalt: input.codeSalt,
        expiresAt: input.expiresAt,
        ipAddress: input.ipAddress ?? null,
      })
      .returning();
    if (!row) {
      throw new Error("Failed to insert lead OTP record.");
    }
    return row;
  }

  async findLatestActiveOtp(email: string): Promise<LeadOtpRecord | null> {
    const now = new Date();
    const [row] = await this.db
      .select()
      .from(leadEmailOtps)
      .where(
        and(
          eq(leadEmailOtps.email, email),
          isNull(leadEmailOtps.consumedAt),
          gt(leadEmailOtps.expiresAt, now),
        ),
      )
      .orderBy(desc(leadEmailOtps.createdAt))
      .limit(1);
    return row ?? null;
  }

  async incrementOtpAttempts(id: string): Promise<void> {
    await this.db
      .update(leadEmailOtps)
      .set({ attempts: sql`${leadEmailOtps.attempts} + 1` })
      .where(eq(leadEmailOtps.id, id));
  }

  async consumeOtp(id: string): Promise<void> {
    await this.db
      .update(leadEmailOtps)
      .set({ consumedAt: new Date() })
      .where(eq(leadEmailOtps.id, id));
  }

  async findLatestPrefillByEmail(
    email: string,
  ): Promise<{ fullName: string | null; phone: string | null }> {
    const [row] = await this.db
      .select({
        fullName: leadInquiries.fullName,
        phone: leadInquiries.phone,
      })
      .from(leadInquiries)
      .where(eq(leadInquiries.email, email))
      .orderBy(desc(leadInquiries.createdAt))
      .limit(1);
    return {
      fullName: row?.fullName ?? null,
      phone: row?.phone ?? null,
    };
  }

  async createInquiryPart1(input: {
    email: string;
    emailVerifiedVia: LeadEmailVerifiedVia;
    fullName: string;
    phone: string;
    phdJourney?: string | null | undefined;
    researchEnergizer?: string | null | undefined;
    doctoralPull?: string | null | undefined;
    fieldOfInterest?: string | null | undefined;
    fieldOfInterestOther?: string | null | undefined;
  }): Promise<LeadInquiryRecord> {
    const now = new Date();
    const [row] = await this.db
      .insert(leadInquiries)
      .values({
        email: input.email,
        emailVerifiedVia: input.emailVerifiedVia,
        fullName: input.fullName,
        phone: input.phone,
        consentAccepted: true,
        consentAcceptedAt: now,
        phdJourney: input.phdJourney ?? null,
        researchEnergizer: input.researchEnergizer ?? null,
        doctoralPull: input.doctoralPull ?? null,
        fieldOfInterest: input.fieldOfInterest ?? null,
        fieldOfInterestOther:
          input.fieldOfInterest === "Other"
            ? (input.fieldOfInterestOther?.trim() ?? null)
            : null,
        sheetSyncStatus: "pending",
        createdAt: now,
        updatedAt: now,
      })
      .returning();
    if (!row) {
      throw new Error("Failed to insert lead inquiry.");
    }
    return row;
  }

  async updateInquiryPart2(input: {
    id: string;
    email: string;
    priorActions: string[];
    planProblemReaction?: string | null | undefined;
    consistentEffortDriver?: string | null | undefined;
    academicPerformance?: string | null | undefined;
    professionalSituation?: string | null | undefined;
    fundingPlan?: string | null | undefined;
    startTimeline?: string | null | undefined;
    mentoringFit?: string | null | undefined;
    discoveryCallInterest: string;
    referralSource: string;
  }): Promise<LeadInquiryRecord | null> {
    const now = new Date();
    const [row] = await this.db
      .update(leadInquiries)
      .set({
        priorActions: input.priorActions,
        planProblemReaction: input.planProblemReaction ?? null,
        consistentEffortDriver: input.consistentEffortDriver ?? null,
        academicPerformance: input.academicPerformance ?? null,
        professionalSituation: input.professionalSituation ?? null,
        fundingPlan: input.fundingPlan ?? null,
        startTimeline: input.startTimeline ?? null,
        mentoringFit: input.mentoringFit ?? null,
        discoveryCallInterest: input.discoveryCallInterest,
        referralSource: input.referralSource,
        part2Completed: true,
        part2CompletedAt: now,
        sheetSyncStatus: "pending",
        updatedAt: now,
      })
      .where(
        and(
          eq(leadInquiries.id, input.id),
          eq(leadInquiries.email, input.email),
        ),
      )
      .returning();
    return row ?? null;
  }

  async withInquirySyncLock(
    inquiryId: string,
    fn: (inquiry: LeadInquirySheetPayload) => Promise<{
      status: LeadSheetSyncStatus;
      rowNumber: number | null;
      error?: string | null;
    }>,
  ): Promise<void> {
    await this.db.transaction(async (tx) => {
      const lockedRows = await tx
        .select()
        .from(leadInquiries)
        .where(eq(leadInquiries.id, inquiryId))
        .for("update")
        .limit(1);
      const row = lockedRows[0];
      if (!row) {
        return;
      }

      const result = await fn({
        id: row.id,
        email: row.email,
        fullName: row.fullName,
        phone: row.phone,
        phdJourney: row.phdJourney,
        researchEnergizer: row.researchEnergizer,
        doctoralPull: row.doctoralPull,
        fieldOfInterest: row.fieldOfInterest,
        fieldOfInterestOther: row.fieldOfInterestOther,
        priorActions: row.priorActions,
        planProblemReaction: row.planProblemReaction,
        consistentEffortDriver: row.consistentEffortDriver,
        academicPerformance: row.academicPerformance,
        professionalSituation: row.professionalSituation,
        fundingPlan: row.fundingPlan,
        startTimeline: row.startTimeline,
        mentoringFit: row.mentoringFit,
        discoveryCallInterest: row.discoveryCallInterest,
        referralSource: row.referralSource,
        sheetRowNumber: row.sheetRowNumber,
        createdAt: row.createdAt,
      });

      await tx
        .update(leadInquiries)
        .set({
          sheetRowNumber: result.rowNumber,
          sheetSyncStatus: result.status,
          sheetSyncError: result.error ?? null,
          sheetSyncedAt:
            result.status === "synced" ? new Date() : row.sheetSyncedAt,
          updatedAt: new Date(),
        })
        .where(eq(leadInquiries.id, inquiryId));
    });
  }
}
