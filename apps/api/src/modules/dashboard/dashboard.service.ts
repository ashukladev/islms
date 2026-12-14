import type {
  DashboardHomeResponse,
  DashboardSlaAlert,
} from "@incepto/contracts";
import {
  applications,
  assessmentReviews,
  auditLogs,
  type Database,
  enrolments,
  mentoringSessions,
  paymentRecords,
  phaseAssignments,
  phaseAuditLog,
  phases,
  programmes,
  students,
  users,
} from "@incepto/db";
import { Inject, Injectable } from "@nestjs/common";
import { and, desc, eq, gte, inArray, isNull, lte, sql } from "drizzle-orm";
import { AUTH_DATABASE } from "../auth/database.token.js";

@Injectable()
export class DashboardService {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  async getHome(now = new Date()): Promise<DashboardHomeResponse> {
    const monthStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1),
    );
    const todayStart = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const todayEnd = new Date(todayStart.getTime() + 24 * 60 * 60 * 1000 - 1);
    const plus48h = new Date(now.getTime() + 48 * 60 * 60 * 1000);

    const [
      [stuCount],
      activeEnrolRows,
      [sessMonthCount],
      [pendingAssessCount],
      [t2PassedCount],
      [overduePayCount],
      missingMeetRows,
      todaySessRows,
      revisitRows,
      appRows,
      recentAuditRows,
    ] = await Promise.all([
      this.db.select({ count: sql<number>`count(*)::int` }).from(students),
      this.db
        .select({
          enrolmentId: enrolments.id,
          studentId: enrolments.studentId,
          studentCode: students.studentCode,
          fullName: students.fullName,
          programmeName: programmes.name,
          programmeType: programmes.programmeType,
          status: enrolments.status,
        })
        .from(enrolments)
        .innerJoin(students, eq(enrolments.studentId, students.id))
        .innerJoin(programmes, eq(enrolments.programmeId, programmes.id))
        .where(inArray(enrolments.status, ["active", "reactivated"])),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(mentoringSessions)
        .where(gte(mentoringSessions.scheduledAt, monthStart)),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(assessmentReviews)
        .where(eq(assessmentReviews.status, "pending")),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(assessmentReviews)
        .where(
          and(
            eq(assessmentReviews.threshold, "t2"),
            eq(assessmentReviews.status, "approved"),
          ),
        ),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(paymentRecords)
        .where(eq(paymentRecords.status, "overdue")),
      this.db
        .select({ count: sql<number>`count(*)::int` })
        .from(mentoringSessions)
        .where(
          and(
            eq(mentoringSessions.status, "scheduled"),
            isNull(mentoringSessions.meetUrl),
            gte(mentoringSessions.scheduledAt, now),
            lte(mentoringSessions.scheduledAt, plus48h),
          ),
        ),
      this.db
        .select({
          id: mentoringSessions.id,
          studentName: students.fullName,
          sessionNo: mentoringSessions.sessionNo,
          scheduledAt: mentoringSessions.scheduledAt,
          meetUrl: mentoringSessions.meetUrl,
          status: mentoringSessions.status,
        })
        .from(mentoringSessions)
        .innerJoin(students, eq(mentoringSessions.studentId, students.id))
        .where(
          and(
            gte(mentoringSessions.scheduledAt, todayStart),
            lte(mentoringSessions.scheduledAt, todayEnd),
          ),
        )
        .orderBy(mentoringSessions.scheduledAt)
        .limit(10),
      this.db
        .select({
          id: phaseAuditLog.id,
          studentId: phaseAuditLog.studentId,
          studentName: students.fullName,
          action: phaseAuditLog.action,
          reason: phaseAuditLog.reason,
          createdAt: phaseAuditLog.createdAt,
        })
        .from(phaseAuditLog)
        .innerJoin(students, eq(phaseAuditLog.studentId, students.id))
        .orderBy(desc(phaseAuditLog.createdAt))
        .limit(5),
      this.db
        .select({
          status: applications.status,
          count: sql<number>`count(*)::int`,
        })
        .from(applications)
        .groupBy(applications.status),
      this.db
        .select({
          id: auditLogs.id,
          action: auditLogs.action,
          actorName: users.name,
          targetType: auditLogs.targetType,
          createdAt: auditLogs.createdAt,
        })
        .from(auditLogs)
        .leftJoin(users, eq(auditLogs.actorId, users.id))
        .orderBy(desc(auditLogs.createdAt))
        .limit(8),
    ]);

    const slaAlerts: DashboardSlaAlert[] = [];
    const missingMeetCount = missingMeetRows[0]?.count ?? 0;
    if (missingMeetCount > 0) {
      slaAlerts.push({
        kind: "missing_meet",
        severity: "red",
        title: `${missingMeetCount} upcoming session(s) missing Google Meet link`,
        detail: "Sessions within 48h have no Meet URL attached.",
        actionUrl: "/admin/sessions/meet-links",
      });
    }
    const overdueCount = overduePayCount?.count ?? 0;
    if (overdueCount > 0) {
      slaAlerts.push({
        kind: "overdue_payment",
        severity: "red",
        title: `${overdueCount} overdue payment instalment(s)`,
        detail: "Review and record overdue payments.",
        actionUrl: "/admin/payments",
      });
    }
    const pendingReviews = pendingAssessCount?.count ?? 0;
    if (pendingReviews > 0) {
      slaAlerts.push({
        kind: "pending_assessment",
        severity: "amber",
        title: `${pendingReviews} Threshold assessment(s) pending review`,
        detail: "Open Threshold 1 / Threshold 2 review queue.",
        actionUrl: "/admin/assessments",
      });
    }

    // Build active students + programme breakdown
    const progMap = new Map<
      string,
      {
        programmeName: string;
        programmeType: "phd" | "dba";
        activeCount: number;
      }
    >();
    for (const row of activeEnrolRows) {
      const existing = progMap.get(row.programmeName);
      if (existing) {
        existing.activeCount += 1;
      } else {
        progMap.set(row.programmeName, {
          programmeName: row.programmeName,
          programmeType: row.programmeType,
          activeCount: 1,
        });
      }
    }

    const activeEnrolmentIds = activeEnrolRows.map((r) => r.enrolmentId);
    const phaseRows =
      activeEnrolmentIds.length === 0
        ? []
        : await this.db
            .select({
              enrolmentId: phaseAssignments.enrolmentId,
              status: phaseAssignments.status,
              blockCode: phases.blockCode,
            })
            .from(phaseAssignments)
            .innerJoin(phases, eq(phaseAssignments.phaseId, phases.id))
            .where(inArray(phaseAssignments.enrolmentId, activeEnrolmentIds));

    const activeStudents = activeEnrolRows.slice(0, 10).map((row) => {
      const myPhases = phaseRows.filter(
        (p) => p.enrolmentId === row.enrolmentId,
      );
      const completed = myPhases.filter((p) => p.status === "completed").length;
      const progressPercent =
        myPhases.length > 0
          ? Math.round((completed / myPhases.length) * 100)
          : 0;
      const current = myPhases.find((p) => p.status === "in_progress");
      return {
        studentId: row.studentId,
        studentCode: row.studentCode,
        fullName: row.fullName,
        programmeName: row.programmeName,
        currentBlockCode: current?.blockCode ?? null,
        progressPercent,
        status: row.status,
      };
    });

    return {
      kpis: {
        totalStudents: stuCount?.count ?? 0,
        activeEnrolments: activeEnrolRows.length,
        sessionsThisMonth: sessMonthCount?.count ?? 0,
        pendingReviewCount: pendingReviews,
        t2PassedCount: t2PassedCount?.count ?? 0,
        overduePaymentsCount: overdueCount,
      },
      slaAlerts,
      activeStudents,
      todaySessions: todaySessRows.map((s) => ({
        id: s.id,
        studentName: s.studentName,
        sessionLabel: `S-${String(s.sessionNo).padStart(2, "0")}`,
        scheduledAt: s.scheduledAt.toISOString(),
        hasMeetUrl: Boolean(s.meetUrl),
        status: s.status,
      })),
      byProgramme: Array.from(progMap.values()),
      recentRevisits: revisitRows.map((r) => ({
        id: r.id,
        studentId: r.studentId,
        studentName: r.studentName,
        action: r.action,
        reason: r.reason,
        createdAt: r.createdAt.toISOString(),
      })),
      pipelineCounts: appRows.map((a) => ({
        status: a.status,
        count: a.count,
      })),
      recentActivity: recentAuditRows.map((a) => ({
        id: a.id,
        action: a.action,
        actorName: a.actorName ?? null,
        targetType: a.targetType,
        createdAt: a.createdAt.toISOString(),
      })),
    };
  }
}
