import { BadRequestException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { AuditService } from "../auth/audit/audit.service.js";
import type { StudentsService } from "../students/students.service.js";
import type { AdmissionsRepository } from "./admissions.repository.js";
import { AdmissionsService } from "./admissions.service.js";

describe("AdmissionsService", () => {
  it("rejects stage skipping and triggers §30A enrolment when transitioning offer_sent -> enrolled", async () => {
    const findForTransition = vi
      .fn()
      .mockResolvedValueOnce({
        id: "app-1",
        status: "received",
        fullName: "Asha Mehta",
        email: "asha@example.com",
        phone: null,
        source: "application",
        notes: null,
        programmeId: "prog-1",
      })
      .mockResolvedValueOnce({
        id: "app-1",
        status: "offer_sent",
        fullName: "Asha Mehta",
        email: "asha@example.com",
        phone: null,
        source: "application",
        notes: null,
        programmeId: "prog-1",
      });
    const applyTransition = vi.fn().mockResolvedValue(undefined);
    const repo = {
      findForTransition,
      applyTransition,
    } as unknown as AdmissionsRepository;

    const enrolStudent = vi.fn().mockResolvedValue({
      studentId: "stu-1",
      studentCode: "ISC-2026-0001",
      enrolmentId: "enr-1",
      userId: "user-1",
      mentorActiveCount: 1,
      mentorLoadWarning: false,
    });
    const studentsService = {
      enrolStudent,
    } as unknown as StudentsService;

    const audit = {
      record: vi.fn().mockResolvedValue(undefined),
    } as unknown as AuditService;

    const service = new AdmissionsService(repo, studentsService, audit);

    await expect(
      service.transitionApplication(
        "app-1",
        { toStatus: "shortlisted" },
        { id: "admin-1", role: "admin" },
      ),
    ).rejects.toThrow(BadRequestException);

    const res = await service.transitionApplication(
      "app-1",
      { toStatus: "enrolled", paymentPlan: "50-50" },
      { id: "admin-1", role: "admin" },
    );

    expect(enrolStudent).toHaveBeenCalledWith(
      expect.objectContaining({
        applicationId: "app-1",
        email: "asha@example.com",
        paymentPlan: "50-50",
      }),
      { id: "admin-1", role: "admin" },
    );
    expect(applyTransition).toHaveBeenCalled();
    expect(res.enrolment?.studentCode).toBe("ISC-2026-0001");
  });
});
