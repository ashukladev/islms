import type {
  PhaseDto,
  ProgrammeDto,
  ProgrammesListResponse,
} from "@incepto/contracts";
import {
  Inject,
  Injectable,
  NotFoundException,
  type OnModuleInit,
} from "@nestjs/common";
import { ProgrammesRepository } from "./programmes.repository.js";

@Injectable()
export class ProgrammesService implements OnModuleInit {
  constructor(
    @Inject(ProgrammesRepository)
    private readonly repository: ProgrammesRepository,
  ) {}

  async onModuleInit(): Promise<void> {
    try {
      await this.repository.ensureSeeded();
    } catch {
      // Allow unit tests or boot checks without a live DB to inspect controllers.
    }
  }

  async listProgrammes(): Promise<ProgrammesListResponse> {
    const { programmeRows, phaseRows } =
      await this.repository.findAllWithPhases();

    const phasesByProgramme = new Map<string, PhaseDto[]>();
    for (const row of phaseRows) {
      const list = phasesByProgramme.get(row.programmeId) ?? [];
      list.push({
        id: row.id,
        programmeId: row.programmeId,
        programmeType: row.programmeType,
        phaseNo: row.phaseNo,
        blockCode: row.blockCode,
        label: row.label,
        coverageLevel: row.coverageLevel,
        sessionCountMin: row.sessionCountMin,
        sessionCountMax: row.sessionCountMax,
        description: row.description,
      });
      phasesByProgramme.set(row.programmeId, list);
    }

    return {
      programmes: programmeRows.map((row) => ({
        id: row.id,
        slug: row.slug,
        name: row.name,
        programmeType: row.programmeType,
        dbaTier: row.dbaTier,
        sessionCountMin: row.sessionCountMin,
        sessionCountMax: row.sessionCountMax,
        durationMonthsMin: row.durationMonthsMin,
        durationMonthsMax: row.durationMonthsMax,
        feeInr: row.feeInr,
        feeUsd: row.feeUsd,
        summary: row.summary,
        deliverablesSummary: row.deliverablesSummary,
        isActive: row.isActive,
        sortOrder: row.sortOrder,
        phases: phasesByProgramme.get(row.id) ?? [],
      })),
    };
  }

  async getProgrammeBySlug(slug: string): Promise<ProgrammeDto> {
    const result = await this.repository.findBySlugWithPhases(slug);
    if (!result) {
      throw new NotFoundException(`Programme '${slug}' not found.`);
    }

    const { programme, phaseRows } = result;
    return {
      id: programme.id,
      slug: programme.slug,
      name: programme.name,
      programmeType: programme.programmeType,
      dbaTier: programme.dbaTier,
      sessionCountMin: programme.sessionCountMin,
      sessionCountMax: programme.sessionCountMax,
      durationMonthsMin: programme.durationMonthsMin,
      durationMonthsMax: programme.durationMonthsMax,
      feeInr: programme.feeInr,
      feeUsd: programme.feeUsd,
      summary: programme.summary,
      deliverablesSummary: programme.deliverablesSummary,
      isActive: programme.isActive,
      sortOrder: programme.sortOrder,
      phases: phaseRows.map((row) => ({
        id: row.id,
        programmeId: row.programmeId,
        programmeType: row.programmeType,
        phaseNo: row.phaseNo,
        blockCode: row.blockCode,
        label: row.label,
        coverageLevel: row.coverageLevel,
        sessionCountMin: row.sessionCountMin,
        sessionCountMax: row.sessionCountMax,
        description: row.description,
      })),
    };
  }
}
