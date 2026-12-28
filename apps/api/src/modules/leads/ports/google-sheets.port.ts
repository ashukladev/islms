import type { LeadSheetSyncStatus } from "@incepto/contracts";

export const GOOGLE_SHEETS_PORT = Symbol("GOOGLE_SHEETS_PORT");

export interface LeadInquirySheetPayload {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  phdJourney: string | null;
  researchEnergizer: string | null;
  doctoralPull: string | null;
  fieldOfInterest: string | null;
  fieldOfInterestOther: string | null;
  priorActions: string[];
  planProblemReaction: string | null;
  consistentEffortDriver: string | null;
  academicPerformance: string | null;
  professionalSituation: string | null;
  fundingPlan: string | null;
  startTimeline: string | null;
  mentoringFit: string | null;
  discoveryCallInterest: string | null;
  referralSource: string | null;
  sheetRowNumber: number | null;
  createdAt: Date;
}

export interface GoogleSheetsUpsertResult {
  status: Extract<LeadSheetSyncStatus, "synced" | "skipped">;
  rowNumber: number | null;
}

export interface GoogleSheetsPort {
  upsertLeadRow(
    inquiry: LeadInquirySheetPayload,
  ): Promise<GoogleSheetsUpsertResult>;
}
