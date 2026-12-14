import { describe, expect, it, vi } from "vitest";
import type { AchievementsService } from "../achievements/achievements.service.js";
import type { AuditService } from "../auth/audit/audit.service.js";
import type { PgBossService } from "../pg-boss/pg-boss.service.js";
import type { StudentsRepository } from "./students.repository.js";
import { StudentsService } from "./students.service.js";

describe("StudentsService", () => {
  it("registers daily auto_archive cron on module init and records audit on enrol", async () => {
    const enrolStudent = vi.fn().mockResolvedValue({
      studentId: "11111111-1111-4111-8111-111111111111",
      studentCode: "ISC-2026-0001",
      enrolmentId: "22222222-2222-4222-8222-222222222222",
      userId: "user-1",
      mentorActiveCount: 8,
      mentorLoadWarning: true,
    });
    const autoArchiveWithdrawnEnrolments = vi.fn().mockResolvedValue(2);

    const repo = {
      enrolStudent,
      autoArchiveWithdrawnEnrolments,
    } as unknown as StudentsRepository;
    const audit = {
      record: vi.fn().mockResolvedValue(undefined),
    } as unknown as AuditService;
    const pgBoss = {
      registerCron: vi.fn().mockResolvedValue(undefined),
    } as unknown as PgBossService;
    const achievements = {
      awardByTrigger: vi.fn().mockResolvedValue(undefined),
    } as unknown as AchievementsService;

    const service = new StudentsService(repo, audit, pgBoss, achievements);
    await service.onModuleInit();
    expect(pgBoss.registerCron).toHaveBeenCalledWith(
      "auto_archive",
      "0 2 * * *",
      expect.any(Function),
    );

    const res = await service.enrolStudent(
      {
        fullName: "Asha Mehta",
        email: "asha@example.com",
        source: "direct",
        programmeId: "33333333-3333-4333-8333-333333333333",
        paymentPlan: "full",
      },
      { id: "admin-1", role: "admin" },
    );
    expect(res.mentorLoadWarning).toBe(true);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "student.enrolled",
        targetId: res.studentId,
      }),
    );

    const archived = await service.autoArchiveWithdrawnEnrolments();
    expect(archived).toBe(2);
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "enrolment.auto_archived",
      }),
    );
  });
});
