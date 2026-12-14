import { describe, expect, it } from "vitest";
import { ProgrammesListResponseSchema } from "./programmes.js";

describe("programmes contracts", () => {
  it("validates a PhD and DBA programme catalogue payload", () => {
    const parsed = ProgrammesListResponseSchema.parse({
      programmes: [
        {
          id: "00000000-0000-4000-8000-000000000001",
          slug: "phd-crest",
          name: "Incepto Crest",
          programmeType: "phd",
          dbaTier: null,
          sessionCountMin: 24,
          sessionCountMax: 24,
          durationMonthsMin: 8,
          durationMonthsMax: 10,
          feeInr: 155000,
          feeUsd: null,
          summary: "P0–P5 (Full)",
          deliverablesSummary: "8 deliverables",
          isActive: true,
          sortOrder: 3,
          phases: [
            {
              id: "00000000-0000-4000-8000-000000000010",
              programmeId: "00000000-0000-4000-8000-000000000001",
              programmeType: "phd",
              phaseNo: 0,
              blockCode: "P0",
              label: "Integrity & Orientation",
              coverageLevel: "core",
              sessionCountMin: 2,
              sessionCountMax: 2,
              description: "Orientation",
            },
          ],
        },
      ],
    });

    expect(parsed.programmes).toHaveLength(1);
    expect(parsed.programmes[0]?.phases[0]?.blockCode).toBe("P0");
  });
});
