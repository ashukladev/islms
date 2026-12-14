import { NotFoundException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { ProgrammesRepository } from "./programmes.repository.js";
import { ProgrammesService } from "./programmes.service.js";

describe("ProgrammesService", () => {
  it("groups phases under each programme", async () => {
    const repo = {
      ensureSeeded: vi.fn(),
      findAllWithPhases: vi.fn().mockResolvedValue({
        programmeRows: [
          {
            id: "p-1",
            slug: "phd-rise",
            name: "Incepto Rise",
            programmeType: "phd",
            dbaTier: null,
            sessionCountMin: 13,
            sessionCountMax: 13,
            durationMonthsMin: 3,
            durationMonthsMax: 5,
            feeInr: 75000,
            feeUsd: null,
            summary: "P0-P4",
            deliverablesSummary: "4 deliverables",
            isActive: true,
            sortOrder: 1,
          },
        ],
        phaseRows: [
          {
            id: "ph-1",
            programmeId: "p-1",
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
      }),
      findBySlugWithPhases: vi.fn(),
    } as unknown as ProgrammesRepository;

    const service = new ProgrammesService(repo);
    const result = await service.listProgrammes();
    expect(result.programmes).toHaveLength(1);
    expect(result.programmes[0]?.phases).toHaveLength(1);
    expect(result.programmes[0]?.phases[0]?.blockCode).toBe("P0");
  });

  it("throws NotFoundException when slug does not exist", async () => {
    const repo = {
      ensureSeeded: vi.fn(),
      findAllWithPhases: vi.fn(),
      findBySlugWithPhases: vi.fn().mockResolvedValue(null),
    } as unknown as ProgrammesRepository;

    const service = new ProgrammesService(repo);
    await expect(service.getProgrammeBySlug("unknown")).rejects.toThrow(
      NotFoundException,
    );
  });
});
