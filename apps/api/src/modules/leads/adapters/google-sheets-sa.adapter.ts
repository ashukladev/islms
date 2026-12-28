import { createSign } from "node:crypto";
import {
  formatFieldOfInterestForSheet,
  formatPriorActionsForSheet,
} from "@incepto/contracts";
import type {
  GoogleSheetsPort,
  GoogleSheetsUpsertResult,
  LeadInquirySheetPayload,
} from "../ports/google-sheets.port.js";

const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const OAUTH_TOKEN_URL = "https://oauth2.googleapis.com/token";
const SHEETS_API_BASE = "https://sheets.googleapis.com/v4/spreadsheets";

// Formula check spans Column B (index 1) and score Columns T..AF (indices 19..31).
const SCORE_FIRST_COL_INDEX = 19; // Column T (0-indexed)
const SCORE_LAST_COL_INDEX = 31; // Column AF (0-indexed, inclusive)

function escapeSheetName(name: string): string {
  return `'${name.replaceAll("'", "''")}'`;
}

export function formatIstTimestamp(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const byType = new Map(parts.map((part) => [part.type, part.value]));
  const hour =
    byType.get("hour") === "24" ? "00" : (byType.get("hour") ?? "00");
  return `${byType.get("day")}/${byType.get("month")}/${byType.get("year")} ${hour}:${byType.get("minute")}:${byType.get("second")}`;
}

export function buildLeadSheetRowValues(inquiry: LeadInquirySheetPayload): {
  timestampCell: string;
  dataCells: string[];
} {
  return {
    timestampCell: formatIstTimestamp(inquiry.createdAt),
    // Exact order for columns C:S (skipping Column B Priority Colour formula!)
    dataCells: [
      inquiry.fullName,
      inquiry.email,
      inquiry.phone,
      inquiry.phdJourney ?? "",
      inquiry.researchEnergizer ?? "",
      inquiry.doctoralPull ?? "",
      formatFieldOfInterestForSheet(
        inquiry.fieldOfInterest,
        inquiry.fieldOfInterestOther,
      ),
      formatPriorActionsForSheet(inquiry.priorActions),
      inquiry.planProblemReaction ?? "",
      inquiry.consistentEffortDriver ?? "",
      inquiry.academicPerformance ?? "",
      inquiry.professionalSituation ?? "",
      inquiry.fundingPlan ?? "",
      inquiry.startTimeline ?? "",
      inquiry.mentoringFit ?? "",
      inquiry.discoveryCallInterest ?? "",
      inquiry.referralSource ?? "",
    ],
  };
}

function base64UrlEncode(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function signServiceAccountJwt(
  serviceAccountEmail: string,
  privateKeyPem: string,
  nowSeconds: number,
): string {
  const header = base64UrlEncode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: serviceAccountEmail,
      scope: SHEETS_SCOPE,
      aud: OAUTH_TOKEN_URL,
      iat: nowSeconds,
      exp: nowSeconds + 3600,
    }),
  );
  const signingInput = `${header}.${claim}`;
  const normalizedKey = privateKeyPem.replaceAll("\\n", "\n");
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(normalizedKey, "base64url");
  return `${signingInput}.${signature}`;
}

interface ValuesGetResponse {
  values?: string[][];
}

interface SpreadsheetMetaResponse {
  sheets?: Array<{
    properties?: {
      sheetId?: number;
      title?: string;
    };
  }>;
}

export interface GoogleSheetsAdapterConfig {
  enabled: boolean;
  spreadsheetId?: string | undefined;
  sheetName: string;
  serviceAccountEmail?: string | undefined;
  privateKey?: string | undefined;
}

export class GoogleSheetsServiceAccountAdapter implements GoogleSheetsPort {
  private accessToken: string | null = null;
  private accessTokenExpiresAtMs = 0;
  private cachedSheetId: number | null = null;

  constructor(
    private readonly config: GoogleSheetsAdapterConfig,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async upsertLeadRow(
    inquiry: LeadInquirySheetPayload,
  ): Promise<GoogleSheetsUpsertResult> {
    if (!this.config.enabled) {
      return { status: "skipped", rowNumber: inquiry.sheetRowNumber };
    }
    const { spreadsheetId, sheetName } = this.requireConfig();
    const token = await this.getAccessToken();
    const escapedSheet = escapeSheetName(sheetName);
    const { timestampCell, dataCells } = buildLeadSheetRowValues(inquiry);

    // Existing row: update columns C:S in place (preserve Col A timestamp, Col B formula, Col T+ scores).
    if (inquiry.sheetRowNumber !== null) {
      await this.batchUpdateValues(spreadsheetId, token, [
        {
          range: `${escapedSheet}!C${inquiry.sheetRowNumber}:S${inquiry.sheetRowNumber}`,
          values: [dataCells],
        },
      ]);
      return { status: "synced", rowNumber: inquiry.sheetRowNumber };
    }

    // New row: find next empty row in Column C so pre-dragged formulas in B / T+ don't shift us down.
    const colCResponse = await this.sheetsFetch<ValuesGetResponse>(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(`${escapedSheet}!C:C`)}?valueRenderOption=UNFORMATTED_VALUE`,
      token,
    );
    const colCValues = colCResponse.values ?? [];
    let lastNonEmptyRow = 1;
    for (let i = 0; i < colCValues.length; i += 1) {
      const cell = colCValues[i]?.[0];
      if (cell !== undefined && cell !== null && String(cell).trim() !== "") {
        lastNonEmptyRow = i + 1;
      }
    }
    const targetRow = Math.max(2, lastNonEmptyRow + 1);

    // Write Col A and Cols C:S as two disjoint ranges so Col B and Cols T+ are NEVER overwritten.
    await this.batchUpdateValues(spreadsheetId, token, [
      {
        range: `${escapedSheet}!A${targetRow}:A${targetRow}`,
        values: [[timestampCell]],
      },
      {
        range: `${escapedSheet}!C${targetRow}:S${targetRow}`,
        values: [dataCells],
      },
    ]);

    if (targetRow > 2) {
      await this.copyMissingFormulasFromPreviousRow(
        spreadsheetId,
        sheetName,
        escapedSheet,
        targetRow,
        token,
      );
    }

    return { status: "synced", rowNumber: targetRow };
  }

  private async copyMissingFormulasFromPreviousRow(
    spreadsheetId: string,
    sheetName: string,
    escapedSheet: string,
    targetRow: number,
    token: string,
  ): Promise<void> {
    const prevRow = targetRow - 1;
    const ranges = [
      `${escapedSheet}!B${prevRow}:B${targetRow}`,
      `${escapedSheet}!T${prevRow}:AF${targetRow}`,
    ];
    const query = ranges
      .map((r) => `ranges=${encodeURIComponent(r)}`)
      .join("&");
    const formulaRes = await this.sheetsFetch<{
      valueRanges?: Array<{ range?: string; values?: string[][] }>;
    }>(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchGet?valueRenderOption=FORMULA&${query}`,
      token,
    );

    const copyColumns: number[] = [];
    const bValues = formulaRes.valueRanges?.[0]?.values ?? [];
    if (this.shouldCopyFormulaCell(bValues[0]?.[0], bValues[1]?.[0])) {
      copyColumns.push(1);
    }

    const scoreValues = formulaRes.valueRanges?.[1]?.values ?? [];
    const prevScores = scoreValues[0] ?? [];
    const targetScores = scoreValues[1] ?? [];
    for (
      let offset = 0;
      offset <= SCORE_LAST_COL_INDEX - SCORE_FIRST_COL_INDEX;
      offset += 1
    ) {
      if (
        this.shouldCopyFormulaCell(prevScores[offset], targetScores[offset])
      ) {
        copyColumns.push(SCORE_FIRST_COL_INDEX + offset);
      }
    }

    if (copyColumns.length === 0) {
      return;
    }

    const sheetId = await this.getSheetId(spreadsheetId, sheetName, token);
    const requests = copyColumns.map((colIndex) => ({
      copyPaste: {
        source: {
          sheetId,
          startRowIndex: prevRow - 1,
          endRowIndex: prevRow,
          startColumnIndex: colIndex,
          endColumnIndex: colIndex + 1,
        },
        destination: {
          sheetId,
          startRowIndex: targetRow - 1,
          endRowIndex: targetRow,
          startColumnIndex: colIndex,
          endColumnIndex: colIndex + 1,
        },
        pasteType: "PASTE_FORMULA",
      },
    }));

    await this.sheetsFetch(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      token,
      {
        method: "POST",
        body: JSON.stringify({ requests }),
      },
    );
  }

  private shouldCopyFormulaCell(
    prevCell: string | undefined,
    targetCell: string | undefined,
  ): boolean {
    if (targetCell !== undefined && String(targetCell).trim() !== "") {
      return false;
    }
    if (typeof prevCell !== "string") {
      return false;
    }
    const trimmed = prevCell.trim();
    if (!trimmed.startsWith("=")) {
      return false;
    }
    if (/ARRAYFORMULA/i.test(trimmed)) {
      return false;
    }
    return true;
  }

  private async getSheetId(
    spreadsheetId: string,
    sheetName: string,
    token: string,
  ): Promise<number> {
    if (this.cachedSheetId !== null) {
      return this.cachedSheetId;
    }
    const meta = await this.sheetsFetch<SpreadsheetMetaResponse>(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}?fields=sheets.properties(sheetId,title)`,
      token,
    );
    const match = meta.sheets?.find(
      (sheet) => sheet.properties?.title === sheetName,
    );
    const sheetId = match?.properties?.sheetId;
    if (typeof sheetId !== "number") {
      throw new Error(`Sheet tab "${sheetName}" not found in spreadsheet.`);
    }
    this.cachedSheetId = sheetId;
    return sheetId;
  }

  private async batchUpdateValues(
    spreadsheetId: string,
    token: string,
    data: Array<{ range: string; values: string[][] }>,
  ): Promise<void> {
    await this.sheetsFetch(
      `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
      token,
      {
        method: "POST",
        body: JSON.stringify({
          valueInputOption: "USER_ENTERED",
          data,
        }),
      },
    );
  }

  private async sheetsFetch<T = unknown>(
    url: string,
    token: string,
    init?: RequestInit,
  ): Promise<T> {
    const response = await this.fetchImpl(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        ...(init?.headers ?? {}),
      },
    });
    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      throw new Error(
        `Google Sheets API error (${response.status}): ${errorText.slice(0, 240)}`,
      );
    }
    return (await response.json()) as T;
  }

  private async getAccessToken(): Promise<string> {
    if (this.accessToken && Date.now() < this.accessTokenExpiresAtMs) {
      return this.accessToken;
    }
    const { serviceAccountEmail, privateKey } = this.requireConfig();
    const nowSeconds = Math.floor(Date.now() / 1000);
    const assertion = signServiceAccountJwt(
      serviceAccountEmail,
      privateKey,
      nowSeconds,
    );
    const body = new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    });
    const response = await this.fetchImpl(OAUTH_TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    if (!response.ok) {
      throw new Error(
        `Google Service Account token exchange failed (${response.status}).`,
      );
    }
    const json = (await response.json()) as {
      access_token?: string;
      expires_in?: number;
    };
    if (!json.access_token) {
      throw new Error("Google OAuth response did not include an access token.");
    }
    this.accessToken = json.access_token;
    const ttlSeconds = Math.max(60, (json.expires_in ?? 3600) - 60);
    this.accessTokenExpiresAtMs = Date.now() + ttlSeconds * 1000;
    return this.accessToken;
  }

  private requireConfig() {
    if (
      !this.config.spreadsheetId ||
      !this.config.serviceAccountEmail ||
      !this.config.privateKey
    ) {
      throw new Error(
        "Google Sheets sync is enabled without full credentials.",
      );
    }
    return {
      spreadsheetId: this.config.spreadsheetId,
      sheetName: this.config.sheetName,
      serviceAccountEmail: this.config.serviceAccountEmail,
      privateKey: this.config.privateKey,
    };
  }
}
