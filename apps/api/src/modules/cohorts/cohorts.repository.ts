import {
  type CohortSeason,
  type CohortStatus,
  cohorts,
  type Database,
  enrolments,
  phaseAssignments,
  programmes,
  students,
  users,
} from "@incepto/db";
import { Inject, Injectable } from "@nestjs/common";
import { and, asc, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { AUTH_DATABASE } from "../auth/database.token.js";

export interface CohortRowWithMeta {
  id: string;
  name: string;
  season: CohortSeason;
  year: number;
  programmeId: string | null;
  programmeName: string | null;
  programmeSlug: string | null;
  startsAt: string;
  endsAt: string;
  capacity: number | null;
  status: CohortStatus;
  defaultMentorId: string | null;
  defaultMentorName: string | null;
  createdAt: Date;
}

@Injectable()
export class CohortsRepository {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  async listCohorts(): Promise<CohortRowWithMeta[]> {
    const rows = await this.db
      .select({
        id: cohorts.id,
        name: cohorts.name,
        season: cohorts.season,
        year: cohorts.year,
        programmeId: cohorts.programmeId,
        programmeName: programmes.name,
        programmeSlug: programmes.slug,
        startsAt: cohorts.startsAt,
        endsAt: cohorts.endsAt,
        capacity: cohorts.capacity,
        status: cohorts.status,
        defaultMentorId: cohorts.defaultMentorId,
        defaultMentorName: users.name,
        createdAt: cohorts.createdAt,
      })
      .from(cohorts)
      .leftJoin(programmes, eq(cohorts.programmeId, programmes.id))
      .leftJoin(users, eq(cohorts.defaultMentorId, users.id))
      .orderBy(desc(cohorts.year), desc(cohorts.startsAt), asc(cohorts.name));

    return rows;
  }

  async getCohortStatsMap(): Promise<
    Map<string, { studentCount: number; avgProgress: number }>
  > {
    const counts = await this.db
      .select({
        cohortId: enrolments.cohortId,
        studentCount: sql<number>`count(distinct ${enrolments.studentId})::int`,
      })
      .from(enrolments)
      .where(ne(enrolments.status, "archived"))
      .groupBy(enrolments.cohortId);

    const progressRows = await this.db
      .select({
        cohortId: enrolments.cohortId,
        totalPhases: sql<number>`count(${phaseAssignments.id})::int`,
        completedPhases: sql<number>`count(*) filter (where ${phaseAssignments.status} = 'completed')::int`,
      })
      .from(enrolments)
      .innerJoin(
        phaseAssignments,
        eq(phaseAssignments.enrolmentId, enrolments.id),
      )
      .where(ne(enrolments.status, "archived"))
      .groupBy(enrolments.cohortId);

    const progressByCohort = new Map<string, number>();
    for (const row of progressRows) {
      if (!row.cohortId || row.totalPhases === 0) {
        continue;
      }
      progressByCohort.set(
        row.cohortId,
        Math.round((row.completedPhases / row.totalPhases) * 100),
      );
    }

    const result = new Map<
      string,
      { studentCount: number; avgProgress: number }
    >();
    for (const row of counts) {
      if (!row.cohortId) {
        continue;
      }
      result.set(row.cohortId, {
        studentCount: row.studentCount,
        avgProgress: progressByCohort.get(row.cohortId) ?? 0,
      });
    }

    return result;
  }

  async listActiveMentors() {
    return this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
      })
      .from(users)
      .where(and(eq(users.role, "mentor"), eq(users.banned, false)))
      .orderBy(asc(users.name));
  }

  async findById(id: string) {
    const [row] = await this.db
      .select()
      .from(cohorts)
      .where(eq(cohorts.id, id))
      .limit(1);
    return row ?? null;
  }

  async findDuplicate(
    season: CohortSeason,
    year: number,
    programmeId: string | null,
  ) {
    const condition = programmeId
      ? and(
          eq(cohorts.season, season),
          eq(cohorts.year, year),
          eq(cohorts.programmeId, programmeId),
        )
      : and(
          eq(cohorts.season, season),
          eq(cohorts.year, year),
          isNull(cohorts.programmeId),
        );

    const [row] = await this.db
      .select({ id: cohorts.id })
      .from(cohorts)
      .where(condition)
      .limit(1);
    return row ?? null;
  }

  async verifyProgrammeExists(programmeId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: programmes.id })
      .from(programmes)
      .where(eq(programmes.id, programmeId))
      .limit(1);
    return Boolean(row);
  }

  async verifyMentorExists(mentorId: string): Promise<boolean> {
    const [row] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.id, mentorId), eq(users.role, "mentor")))
      .limit(1);
    return Boolean(row);
  }

  async insertCohort(values: {
    name: string;
    season: CohortSeason;
    year: number;
    programmeId: string | null;
    startsAt: string;
    endsAt: string;
    capacity: number | null;
    defaultMentorId: string | null;
    createdBy: string;
  }) {
    const [created] = await this.db.insert(cohorts).values(values).returning();
    return created;
  }

  async updateCohort(
    id: string,
    values: Partial<{
      status: CohortStatus;
      capacity: number | null;
      defaultMentorId: string | null;
    }>,
  ) {
    const [updated] = await this.db
      .update(cohorts)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(cohorts.id, id))
      .returning();
    return updated ?? null;
  }

  async bulkAssignMentor(cohortId: string, mentorId: string) {
    return this.db.transaction(async (tx) => {
      await tx
        .update(cohorts)
        .set({ defaultMentorId: mentorId, updatedAt: new Date() })
        .where(eq(cohorts.id, cohortId));

      const updatedEnrolments = await tx
        .update(enrolments)
        .set({ mentorId, updatedAt: new Date() })
        .where(
          and(
            eq(enrolments.cohortId, cohortId),
            ne(enrolments.status, "archived"),
          ),
        )
        .returning({ id: enrolments.id });

      return updatedEnrolments.length;
    });
  }

  async getExportRows(cohortId: string) {
    return this.db
      .select({
        studentCode: students.studentCode,
        fullName: students.fullName,
        email: students.email,
        programmeName: programmes.name,
        enrolmentStatus: enrolments.status,
        mentorName: users.name,
        enrolledAt: enrolments.enrolledAt,
      })
      .from(enrolments)
      .innerJoin(students, eq(enrolments.studentId, students.id))
      .innerJoin(programmes, eq(enrolments.programmeId, programmes.id))
      .leftJoin(users, eq(enrolments.mentorId, users.id))
      .where(eq(enrolments.cohortId, cohortId))
      .orderBy(asc(students.studentCode));
  }
}
