import { ConflictException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { AuditService } from "../auth/audit/audit.service.js";
import type { CohortsRepository } from "./cohorts.repository.js";
import { buildCohortMetadata, CohortsService } from "./cohorts.service.js";

describe("CohortsService", () => {
  it("auto-generates cohort name and season start/end dates", () => {
    expect(buildCohortMetadata("autumn", 2027)).toEqual({
      name: "Autumn 2027",
      startsAt: "2027-10-01",
      endsAt: "2027-12-31",
    });
    expect(buildCohortMetadata("winter", 2026)).toEqual({
      name: "Winter 2026",
      startsAt: "2026-01-01",
      endsAt: "2026-03-31",
    });
  });

  it("throws ConflictException when duplicate season+year+programme exists", async () => {
    const repo = {
      findDuplicate: vi.fn().mockResolvedValue({ id: "existing-id" }),
    } as unknown as CohortsRepository;
    const audit = { record: vi.fn() } as unknown as AuditService;

    const service = new CohortsService(repo, audit);
    await expect(
      service.createCohort(
        { season: "autumn", year: 2027, programmeId: null },
        { id: "admin-1", role: "admin" },
      ),
    ).rejects.toThrow(ConflictException);
  });

  it("computes capacityWarning when studentCount meets or exceeds capacity", async () => {
    const repo = {
      listCohorts: vi.fn().mockResolvedValue([
        {
          id: "c-1",
          name: "Autumn 2026",
          season: "autumn",
          year: 2026,
          programmeId: null,
          programmeName: null,
          programmeSlug: null,
          startsAt: "2026-10-01",
          endsAt: "2026-12-31",
          capacity: 5,
          status: "active",
          defaultMentorId: null,
          defaultMentorName: null,
          createdAt: new Date("2026-10-01T00:00:00Z"),
        },
      ]),
      getCohortStatsMap: vi
        .fn()
        .mockResolvedValue(
          new Map([["c-1", { studentCount: 5, avgProgress: 40 }]]),
        ),
      listActiveMentors: vi.fn().mockResolvedValue([]),
    } as unknown as CohortsRepository;
    const audit = { record: vi.fn() } as unknown as AuditService;

    const service = new CohortsService(repo, audit);
    const result = await service.listCohorts();
    expect(result.cohorts[0]?.capacityWarning).toBe(true);
    expect(result.cohorts[0]?.avgProgress).toBe(40);
  });

  it("neutralizes formula prefixes in CSV export and records audit log", async () => {
    const repo = {
      findById: vi.fn().mockResolvedValue({ id: "c-1", name: "Autumn 2026" }),
      getExportRows: vi.fn().mockResolvedValue([
        {
          studentCode: "ISC-2026-0001",
          fullName: "=CMD()",
          email: "priya@example.com",
          programmeName: "Incepto Crest",
          enrolmentStatus: "active",
          mentorName: "Dr. Pavitra",
          enrolledAt: new Date("2026-10-01T00:00:00Z"),
        },
      ]),
    } as unknown as CohortsRepository;
    const audit = { record: vi.fn() } as unknown as AuditService;

    const service = new CohortsService(repo, audit);
    const exported = await service.exportCohortCsv("c-1", {
      id: "admin-1",
      role: "admin",
    });

    expect(exported.filename).toBe("cohort-autumn-2026.csv");
    expect(exported.csv).toContain("'=CMD()");
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "cohort.csv_exported" }),
    );
  });
});
