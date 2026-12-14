import type {
  AchievementsOverviewResponse,
  AchievementTriggerEvent,
  Principal,
} from "@incepto/contracts";
import {
  achievementTypes,
  cohorts,
  type Database,
  enrolments,
  seedAchievementTypes,
  studentAchievements,
  students,
} from "@incepto/db";
import { Inject, Injectable } from "@nestjs/common";
import { asc, desc, eq, inArray } from "drizzle-orm";
import { AUTH_DATABASE } from "../auth/database.token.js";

@Injectable()
export class AchievementsRepository {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  async ensureSeeded(): Promise<void> {
    await seedAchievementTypes(this.db);
  }

  async awardByTrigger(
    studentId: string,
    triggerEvent: AchievementTriggerEvent,
    triggeredBy: string,
  ): Promise<void> {
    const matchingTypes = await this.db
      .select({ id: achievementTypes.id })
      .from(achievementTypes)
      .where(eq(achievementTypes.triggerEvent, triggerEvent));

    if (matchingTypes.length === 0) {
      await this.ensureSeeded();
      const seededTypes = await this.db
        .select({ id: achievementTypes.id })
        .from(achievementTypes)
        .where(eq(achievementTypes.triggerEvent, triggerEvent));
      for (const item of seededTypes) {
        await this.db
          .insert(studentAchievements)
          .values({
            studentId,
            achievementTypeId: item.id,
            triggeredBy,
          })
          .onConflictDoNothing({
            target: [
              studentAchievements.studentId,
              studentAchievements.achievementTypeId,
            ],
          });
      }
      return;
    }

    for (const item of matchingTypes) {
      await this.db
        .insert(studentAchievements)
        .values({
          studentId,
          achievementTypeId: item.id,
          triggeredBy,
        })
        .onConflictDoNothing({
          target: [
            studentAchievements.studentId,
            studentAchievements.achievementTypeId,
          ],
        });
    }
  }

  async listOverview(
    principal: Pick<Principal, "id" | "role">,
    studentId?: string,
  ): Promise<AchievementsOverviewResponse> {
    let types = await this.db
      .select()
      .from(achievementTypes)
      .orderBy(asc(achievementTypes.sortOrder));

    if (types.length === 0) {
      await this.ensureSeeded();
      types = await this.db
        .select()
        .from(achievementTypes)
        .orderBy(asc(achievementTypes.sortOrder));
    }

    const allowedStudentIds = await this.resolveAllowedStudentIds(
      principal,
      studentId,
    );

    if (allowedStudentIds !== null && allowedStudentIds.length === 0) {
      return {
        achievementTypes: types.map((t) => ({
          id: t.id,
          slug: t.slug,
          title: t.title,
          description: t.description,
          icon: t.icon,
          triggerEvent: t.triggerEvent,
          sortOrder: t.sortOrder,
        })),
        awarded: [],
      };
    }

    const rows = await this.db
      .select({
        id: studentAchievements.id,
        studentId: studentAchievements.studentId,
        studentName: students.fullName,
        studentCode: students.studentCode,
        achievementTypeId: studentAchievements.achievementTypeId,
        slug: achievementTypes.slug,
        title: achievementTypes.title,
        description: achievementTypes.description,
        icon: achievementTypes.icon,
        triggerEvent: achievementTypes.triggerEvent,
        awardedAt: studentAchievements.awardedAt,
        triggeredBy: studentAchievements.triggeredBy,
      })
      .from(studentAchievements)
      .innerJoin(students, eq(studentAchievements.studentId, students.id))
      .innerJoin(
        achievementTypes,
        eq(studentAchievements.achievementTypeId, achievementTypes.id),
      )
      .where(
        allowedStudentIds !== null
          ? inArray(studentAchievements.studentId, allowedStudentIds)
          : undefined,
      )
      .orderBy(desc(studentAchievements.awardedAt));

    return {
      achievementTypes: types.map((t) => ({
        id: t.id,
        slug: t.slug,
        title: t.title,
        description: t.description,
        icon: t.icon,
        triggerEvent: t.triggerEvent,
        sortOrder: t.sortOrder,
      })),
      awarded: rows.map((row) => ({
        id: row.id,
        studentId: row.studentId,
        studentName: row.studentName,
        studentCode: row.studentCode,
        achievementTypeId: row.achievementTypeId,
        slug: row.slug,
        title: row.title,
        description: row.description,
        icon: row.icon,
        triggerEvent: row.triggerEvent,
        awardedAt: row.awardedAt.toISOString(),
        triggeredBy: row.triggeredBy,
      })),
    };
  }

  private async resolveAllowedStudentIds(
    principal: Pick<Principal, "id" | "role">,
    requestedStudentId?: string,
  ): Promise<string[] | null> {
    if (principal.role === "admin") {
      return requestedStudentId ? [requestedStudentId] : null;
    }

    if (principal.role === "student") {
      const [own] = await this.db
        .select({ id: students.id })
        .from(students)
        .where(eq(students.userId, principal.id))
        .limit(1);
      if (!own) {
        return [];
      }
      if (requestedStudentId && requestedStudentId !== own.id) {
        return [];
      }
      return [own.id];
    }

    // Mentor: assigned enrolments or cohorts
    const mentorEnrolments = await this.db
      .select({
        studentId: enrolments.studentId,
        mentorId: enrolments.mentorId,
        cohortMentorId: cohorts.defaultMentorId,
      })
      .from(enrolments)
      .leftJoin(cohorts, eq(enrolments.cohortId, cohorts.id));

    const ids = Array.from(
      new Set(
        mentorEnrolments
          .filter(
            (row) =>
              row.mentorId === principal.id ||
              row.cohortMentorId === principal.id,
          )
          .map((row) => row.studentId),
      ),
    );

    if (requestedStudentId) {
      return ids.includes(requestedStudentId) ? [requestedStudentId] : [];
    }
    return ids;
  }
}
