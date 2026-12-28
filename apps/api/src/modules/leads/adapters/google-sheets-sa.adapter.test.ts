import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import type { LeadInquirySheetPayload } from "../ports/google-sheets.port.js";
import {
  buildLeadSheetRowValues,
  formatIstTimestamp,
  GoogleSheetsServiceAccountAdapter,
} from "./google-sheets-sa.adapter.js";

const { privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
  publicKeyEncoding: { type: "spki", format: "pem" },
});

function sampleInquiry(
  overrides: Partial<LeadInquirySheetPayload> = {},
): LeadInquirySheetPayload {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    email: "priya@example.com",
    fullName: "Priya Sharma",
    phone: "9876543210",
    phdJourney: "Actively planning to apply within a year",
    researchEnergizer: "Solving real-world problems",
    doctoralPull: "Becoming faculty/professor in future",
    fieldOfInterest: "Other",
    fieldOfInterestOther: "Public Policy",
    priorActions: [
      "Started reading in my area of interest",
      "Drafted a research idea or proposal outline",
    ],
    planProblemReaction:
      "I'd rework my approach around the new information and keep going",
    consistentEffortDriver:
      "I broke it into smaller pieces so I always had something to complete",
    academicPerformance: "Consistently strong across both",
    professionalSituation: "Mid-career professional (4-10 yrs)",
    fundingPlan: "Looking for a scholarship or funded position",
    startTimeline: "6-12 months",
    mentoringFit: "Yes, exactly what I want",
    discoveryCallInterest: "Yes, Definitely",
    referralSource: "Linkedin",
    sheetRowNumber: null,
    createdAt: new Date("2026-12-28T13:30:00.000Z"),
    ...overrides,
  };
}

describe("GoogleSheetsServiceAccountAdapter", () => {
  it("formats IST timestamps and maps columns C:S verbatim without Column B", () => {
    expect(formatIstTimestamp(new Date("2026-12-28T13:30:00.000Z"))).toBe(
      "28/12/2026 19:00:00",
    );

    const row = buildLeadSheetRowValues(sampleInquiry());
    expect(row.timestampCell).toBe("28/12/2026 19:00:00");
    expect(row.dataCells).toHaveLength(17);
    expect(row.dataCells).toEqual([
      "Priya Sharma",
      "priya@example.com",
      "9876543210",
      "Actively planning to apply within a year",
      "Solving real-world problems",
      "Becoming faculty/professor in future",
      "Public Policy",
      "Drafted a research idea or proposal outline, Started reading in my area of interest",
      "I'd rework my approach around the new information and keep going",
      "I broke it into smaller pieces so I always had something to complete",
      "Consistently strong across both",
      "Mid-career professional (4-10 yrs)",
      "Looking for a scholarship or funded position",
      "6-12 months",
      "Yes, exactly what I want",
      "Yes, Definitely",
      "Linkedin",
    ]);
  });

  it("skips sync cleanly when disabled", async () => {
    const fetchMock = vi.fn();
    const adapter = new GoogleSheetsServiceAccountAdapter(
      { enabled: false, sheetName: "Form Responses 1" },
      fetchMock as unknown as typeof fetch,
    );
    const result = await adapter.upsertLeadRow(sampleInquiry());
    expect(result).toEqual({ status: "skipped", rowNumber: null });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("writes new row to A{N} and C{N}:S{N}, skips B, and copies missing non-ARRAYFORMULA formulas", async () => {
    const calls: Array<{ url: string; body?: string | undefined }> = [];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({
        url,
        body: typeof init?.body === "string" ? init.body : undefined,
      });
      if (url === "https://oauth2.googleapis.com/token") {
        return new Response(
          JSON.stringify({ access_token: "ya29.test", expires_in: 3600 }),
          { status: 200 },
        );
      }
      if (url.includes("/values/") && url.includes("C%3AC")) {
        return new Response(
          JSON.stringify({ values: [["Full Name"], ["Existing Lead"]] }),
          { status: 200 },
        );
      }
      if (url.includes("values:batchUpdate")) {
        return new Response(JSON.stringify({ totalUpdatedCells: 18 }), {
          status: 200,
        });
      }
      if (url.includes("values:batchGet")) {
        return new Response(
          JSON.stringify({
            valueRanges: [
              {
                range: "'Form Responses 1'!B2:B3",
                values: [['=IF(T2>=10,"Green","Amber")'], [""]],
              },
              {
                range: "'Form Responses 1'!T2:AF3",
                values: [
                  ["=SUM(U2:V2)", '=ARRAYFORMULA(IF(C2:C="","",1))'],
                  ["", ""],
                ],
              },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.includes("?fields=sheets.properties")) {
        return new Response(
          JSON.stringify({
            sheets: [
              { properties: { sheetId: 42, title: "Form Responses 1" } },
            ],
          }),
          { status: 200 },
        );
      }
      if (url.endsWith(":batchUpdate")) {
        return new Response(JSON.stringify({ replies: [] }), { status: 200 });
      }
      return new Response("Not found", { status: 404 });
    });

    const adapter = new GoogleSheetsServiceAccountAdapter(
      {
        enabled: true,
        spreadsheetId: "sheet-abc",
        sheetName: "Form Responses 1",
        serviceAccountEmail: "bot@project.iam.gserviceaccount.com",
        privateKey,
      },
      fetchMock as unknown as typeof fetch,
    );

    const result = await adapter.upsertLeadRow(sampleInquiry());
    expect(result).toEqual({ status: "synced", rowNumber: 3 });

    const valuesWrite = calls.find((c) => c.url.includes("values:batchUpdate"));
    expect(valuesWrite?.body).toBeDefined();
    const parsedWrite = JSON.parse(valuesWrite?.body ?? "{}") as {
      data: Array<{ range: string; values: string[][] }>;
    };
    expect(parsedWrite.data.map((d) => d.range)).toEqual([
      "'Form Responses 1'!A3:A3",
      "'Form Responses 1'!C3:S3",
    ]);

    const copyCall = calls.find(
      (c) =>
        !c.url.includes("values:batchUpdate") && c.url.endsWith(":batchUpdate"),
    );
    expect(copyCall?.body).toBeDefined();
    const parsedCopy = JSON.parse(copyCall?.body ?? "{}") as {
      requests: Array<{
        copyPaste: {
          source: { startColumnIndex: number };
          destination: { startRowIndex: number; startColumnIndex: number };
          pasteType: string;
        };
      }>;
    };
    // Copies Col B (index 1) and Col T (index 19), skipping Col U (ARRAYFORMULA).
    expect(
      parsedCopy.requests.map((r) => r.copyPaste.source.startColumnIndex),
    ).toEqual([1, 19]);
    expect(parsedCopy.requests[0]?.copyPaste.pasteType).toBe("PASTE_FORMULA");
    expect(parsedCopy.requests[0]?.copyPaste.destination.startRowIndex).toBe(2);
  });

  it("updates existing row C{N}:S{N} in place on Part 2 without rewriting Timestamp or Col B", async () => {
    const calls: Array<{ url: string; body?: string | undefined }> = [];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({
        url,
        body: typeof init?.body === "string" ? init.body : undefined,
      });
      if (url === "https://oauth2.googleapis.com/token") {
        return new Response(
          JSON.stringify({ access_token: "ya29.test", expires_in: 3600 }),
          { status: 200 },
        );
      }
      return new Response(JSON.stringify({ totalUpdatedCells: 17 }), {
        status: 200,
      });
    });

    const adapter = new GoogleSheetsServiceAccountAdapter(
      {
        enabled: true,
        spreadsheetId: "sheet-abc",
        sheetName: "Form Responses 1",
        serviceAccountEmail: "bot@project.iam.gserviceaccount.com",
        privateKey,
      },
      fetchMock as unknown as typeof fetch,
    );

    const result = await adapter.upsertLeadRow(
      sampleInquiry({ sheetRowNumber: 7 }),
    );
    expect(result).toEqual({ status: "synced", rowNumber: 7 });

    const valuesWrite = calls.find((c) => c.url.includes("values:batchUpdate"));
    const parsedWrite = JSON.parse(valuesWrite?.body ?? "{}") as {
      data: Array<{ range: string }>;
    };
    expect(parsedWrite.data.map((d) => d.range)).toEqual([
      "'Form Responses 1'!C7:S7",
    ]);
  });
});
