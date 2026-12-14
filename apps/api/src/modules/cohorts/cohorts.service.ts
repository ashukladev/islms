import type {
  BulkAssignMentorRequest,
  CohortSeason,
  CohortSummaryDto,
  CohortsListResponse,
  CreateCohortRequest,
  UpdateCohortRequest,
  UserRole,
} from "@incepto/contracts";
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { AuditService } from "../auth/audit/audit.service.js";
import { CohortsRepository } from "./cohorts.repository.js";

const SEASON_LABELS: Record<CohortSeason, string> = {
  winter: "Winter",
  spring: "Spring",
  summer: "Summer",
  autumn: "Autumn",
};

const SEASON_DATES: Record<CohortSeason, { start: string; end: string }> = {
  winter: { start: "01-01", end: "03-31" },
  spring: { start: "04-01", end: "06-30" },
  summer: { start: "07-01", end: "09-30" },
  autumn: { start: "10-01", end: "12-31" },
};

export function buildCohortMetadata(season: CohortSeason, year: number) {
  const dates = SEASON_DATES[season];
  return {
    name: `${SEASON_LABELS[season]} ${year}`,
    startsAt: `${year}-${dates.start}`,
    endsAt: `${year}-${dates.end}`,
  };
}

function escapeCsvCell(value: string): string {
  const neutralized = /^[=+\-@]/.test(value) ? `'${value}` : value;
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replaceAll('"', '""')}"`;
  }
  return neutralized;
}

@Injectable()
export class CohortsService {
  constructor(
    @Inject(CohortsRepository) private readonly repository: CohortsRepository,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  async listCohorts(): Promise<CohortsListResponse> {
    const [rows, statsMap, mentors] = await Promise.all([
      this.repository.listCohorts(),
      this.repository.getCohortStatsMap(),
      this.repository.listActiveMentors(),
    ]);

    return {
      cohorts: rows.map((row) => {
        const stats = statsMap.get(row.id) ?? {
          studentCount: 0,
          avgProgress: 0,
        };
        return {
          id: row.id,
          name: row.name,
          season: row.season,
          year: row.year,
          programmeId: row.programmeId,
          programmeName: row.programmeName,
          programmeSlug: row.programmeSlug,
          startsAt: row.startsAt,
          endsAt: row.endsAt,
          capacity: row.capacity,
          status: row.status,
          defaultMentorId: row.defaultMentorId,
          defaultMentorName: row.defaultMentorName,
          studentCount: stats.studentCount,
          avgProgress: stats.avgProgress,
          capacityWarning:
            row.capacity !== null && stats.studentCount >= row.capacity,
          createdAt: row.createdAt.toISOString(),
        };
      }),
      mentors,
    };
  }

  async createCohort(
    input: CreateCohortRequest,
    actor: { id: string; role: UserRole },
  ): Promise<CohortSummaryDto> {
    const programmeId = input.programmeId ?? null;
    if (programmeId) {
      const exists = await this.repository.verifyProgrammeExists(programmeId);
      if (!exists) {
        throw new BadRequestException("Selected programme does not exist.");
      }
    }

    const defaultMentorId = input.defaultMentorId ?? null;
    if (defaultMentorId) {
      const mentorOk =
        await this.repository.verifyMentorExists(defaultMentorId);
      if (!mentorOk) {
        throw new BadRequestException("Selected default mentor is invalid.");
      }
    }

    const duplicate = await this.repository.findDuplicate(
      input.season,
      input.year,
      programmeId,
    );
    if (duplicate) {
      throw new ConflictException(
        "A cohort for this season, year, and programme already exists.",
      );
    }

    const meta = buildCohortMetadata(input.season, input.year);
    const created = await this.repository.insertCohort({
      name: meta.name,
      season: input.season,
      year: input.year,
      programmeId,
      startsAt: meta.startsAt,
      endsAt: meta.endsAt,
      capacity: input.capacity ?? null,
      defaultMentorId,
      createdBy: actor.id,
    });

    if (!created) {
      throw new BadRequestException("Failed to create cohort.");
    }

    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "cohort.created",
      targetType: "cohort",
      targetId: created.id,
      metadata: {
        name: created.name,
        season: created.season,
        year: created.year,
        programmeId: created.programmeId,
      },
    });

    const list = await this.listCohorts();
    const summary = list.cohorts.find((c) => c.id === created.id);
    if (!summary) {
      throw new NotFoundException("Created cohort could not be loaded.");
    }
    return summary;
  }

  async updateCohort(
    cohortId: string,
    input: UpdateCohortRequest,
    actor: { id: string; role: UserRole },
  ): Promise<CohortSummaryDto> {
    const existing = await this.repository.findById(cohortId);
    if (!existing) {
      throw new NotFoundException("Cohort not found.");
    }

    if (input.defaultMentorId) {
      const mentorOk = await this.repository.verifyMentorExists(
        input.defaultMentorId,
      );
      if (!mentorOk) {
        throw new BadRequestException("Selected default mentor is invalid.");
      }
    }

    const patch: {
      status?: typeof existing.status;
      capacity?: number | null;
      defaultMentorId?: string | null;
    } = {};
    if (input.status !== undefined) {
      patch.status = input.status;
    }
    if (input.capacity !== undefined) {
      patch.capacity = input.capacity;
    }
    if (input.defaultMentorId !== undefined) {
      patch.defaultMentorId = input.defaultMentorId;
    }

    await this.repository.updateCohort(cohortId, patch);

    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "cohort.updated",
      targetType: "cohort",
      targetId: cohortId,
      metadata: {
        status: input.status ?? existing.status,
        capacity: input.capacity ?? existing.capacity,
      },
    });

    const list = await this.listCohorts();
    const summary = list.cohorts.find((c) => c.id === cohortId);
    if (!summary) {
      throw new NotFoundException("Cohort not found.");
    }
    return summary;
  }

  async bulkAssignMentor(
    cohortId: string,
    input: BulkAssignMentorRequest,
    actor: { id: string; role: UserRole },
  ): Promise<{ updatedEnrolments: number }> {
    const existing = await this.repository.findById(cohortId);
    if (!existing) {
      throw new NotFoundException("Cohort not found.");
    }

    const mentorOk = await this.repository.verifyMentorExists(input.mentorId);
    if (!mentorOk) {
      throw new BadRequestException("Selected mentor is invalid.");
    }

    const updatedEnrolments = await this.repository.bulkAssignMentor(
      cohortId,
      input.mentorId,
    );

    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "cohort.mentor_bulk_assigned",
      targetType: "cohort",
      targetId: cohortId,
      metadata: {
        mentorId: input.mentorId,
        updatedEnrolments,
      },
    });

    return { updatedEnrolments };
  }

  async exportCohortCsv(
    cohortId: string,
    actor: { id: string; role: UserRole },
  ): Promise<{ filename: string; csv: string }> {
    const existing = await this.repository.findById(cohortId);
    if (!existing) {
      throw new NotFoundException("Cohort not found.");
    }

    const rows = await this.repository.getExportRows(cohortId);
    const header = [
      "Student Code",
      "Full Name",
      "Email",
      "Programme",
      "Enrolment Status",
      "Assigned Mentor",
      "Enrolled At",
    ].join(",");

    const lines = rows.map((row) =>
      [
        escapeCsvCell(row.studentCode),
        escapeCsvCell(row.fullName),
        escapeCsvCell(row.email),
        escapeCsvCell(row.programmeName),
        escapeCsvCell(row.enrolmentStatus),
        escapeCsvCell(row.mentorName ?? "Unassigned"),
        escapeCsvCell(row.enrolledAt.toISOString()),
      ].join(","),
    );

    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "cohort.csv_exported",
      targetType: "cohort",
      targetId: cohortId,
      metadata: { rowCount: rows.length },
    });

    const slugName = existing.name.toLowerCase().replaceAll(/\s+/g, "-");
    return {
      filename: `cohort-${slugName}.csv`,
      csv: [header, ...lines].join("\n"),
    };
  }
}
