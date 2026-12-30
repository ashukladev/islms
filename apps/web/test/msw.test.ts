import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";

const server = setupServer(
  http.get("http://api.test/health", () => HttpResponse.json({ status: "ok" })),
  http.get("http://api.test/api/auth/get-session", () =>
    HttpResponse.json({ authenticated: false, principal: null }),
  ),
  http.post("http://api.test/auth/login", () =>
    HttpResponse.json({ message: "Authentication required" }, { status: 401 }),
  ),
  http.get("http://api.test/auth/totp/challenge", () =>
    HttpResponse.json({ pending: true }),
  ),
  http.post("http://api.test/auth/totp/recovery", () =>
    HttpResponse.json({ token: "session-token" }),
  ),
  http.get("http://api.test/programmes", () =>
    HttpResponse.json({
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
          phases: [],
        },
      ],
    }),
  ),
  http.post("http://api.test/cohorts", () =>
    HttpResponse.json(
      {
        id: "00000000-0000-4000-8000-000000000100",
        name: "Autumn 2027",
        season: "autumn",
        year: 2027,
        programmeId: null,
        programmeName: null,
        programmeSlug: null,
        startsAt: "2027-10-01",
        endsAt: "2027-12-31",
        capacity: 12,
        status: "open",
        defaultMentorId: null,
        defaultMentorName: null,
        studentCount: 0,
        avgProgress: 0,
        capacityWarning: false,
        createdAt: "2026-12-14T00:00:00.000Z",
      },
      { status: 201 },
    ),
  ),
  http.get("http://api.test/applications", () =>
    HttpResponse.json({
      applications: [
        {
          id: "app-1",
          fullName: "Neha Kulkarni",
          email: "neha@example.com",
          status: "received",
        },
      ],
    }),
  ),
  http.get("http://api.test/students", () =>
    HttpResponse.json({
      students: [
        {
          id: "stu-1",
          studentCode: "ISC-2026-0001",
          fullName: "Neha Kulkarni",
          enrolmentStatus: "active",
        },
      ],
    }),
  ),
  http.get("http://api.test/sessions", () =>
    HttpResponse.json({
      items: [
        {
          id: "sess-1",
          sessionLabel: "S-01",
          status: "scheduled",
          joinState: "missing_48h",
        },
      ],
      total: 1,
    }),
  ),
  http.patch("http://api.test/sessions/:id/meet-url", () =>
    HttpResponse.json({
      id: "sess-1",
      sessionLabel: "S-01",
      meetUrl: "https://meet.google.com/abc-defg-hij",
    }),
  ),
  http.get("http://api.test/sessions/:id/notes", () =>
    HttpResponse.json({
      id: "note-1",
      sessionId: "sess-1",
      studentFeedback: "Great literature synthesis.",
      updatedAt: "2026-10-26T06:00:00Z",
    }),
  ),
  http.get("http://api.test/sessions/calendar", () =>
    HttpResponse.json({
      year: 2026,
      month: 10,
      items: [{ id: "sess-1", sessionLabel: "S-01", colourKey: "blue" }],
    }),
  ),
  http.get("http://api.test/sessions/workload", () =>
    HttpResponse.json({
      self: { mentorId: "m-1", totalStudents: 4, sessionsThisWeek: 2 },
      allMentors: [],
    }),
  ),
  http.get("http://api.test/documents", () =>
    HttpResponse.json({
      documents: [
        {
          id: "doc-1",
          fileName: "Priya_Goals_Draft.pdf",
          fileType: "pdf",
          visibleToStudent: true,
        },
      ],
      total: 1,
    }),
  ),
  http.get("http://api.test/documents/recycle-bin", () =>
    HttpResponse.json({
      documents: [
        {
          id: "doc-old",
          fileName: "OldCV_Draft.pdf",
          daysRemaining: 12,
        },
      ],
      total: 1,
    }),
  ),
  http.get("http://api.test/achievements", () =>
    HttpResponse.json({
      achievementTypes: [{ slug: "first-session", title: "First Session" }],
      awarded: [],
    }),
  ),
  http.get("http://api.test/scholar-vault", () =>
    HttpResponse.json({
      items: [{ id: "vault-1", title: "Career Goals Statement" }],
      total: 1,
    }),
  ),
  http.post(
    "http://api.test/students/stu-1/enrolments/enrol-1/phase-action",
    () =>
      HttpResponse.json({
        enrolmentId: "enrol-1",
        studentId: "stu-1",
        assignments: [{ phaseId: "p0", status: "in_progress" }],
        auditLog: [{ id: "audit-1", action: "revisit" }],
      }),
  ),
  http.get("http://api.test/payments", () =>
    HttpResponse.json({
      kpis: {
        receivedQuarterInr: 77500,
        pendingInr: 0,
        overdueInr: 0,
        overdueCount: 0,
        activePayingStudents: 1,
      },
      records: [{ id: "pay-1", invoiceNo: "INV-2026-0041-A", status: "paid" }],
    }),
  ),
  http.get("http://api.test/notifications", () =>
    HttpResponse.json({ items: [], unreadCount: 0 }),
  ),
  http.get("http://api.test/assessments", () =>
    HttpResponse.json({
      items: [{ id: "ass-1", threshold: "t1", status: "pending" }],
      total: 1,
    }),
  ),
  http.get("http://api.test/dashboard/home", () =>
    HttpResponse.json({
      kpis: { totalStudents: 1, activeEnrolments: 1 },
      slaAlerts: [],
    }),
  ),
  http.get("http://api.test/admin/users", () =>
    HttpResponse.json({
      users: [{ id: "u-1", role: "admin", twoFactorEnabled: true }],
      total: 1,
    }),
  ),
  http.post("http://api.test/leads/otp/request", () =>
    HttpResponse.json({
      sent: true,
      expiresInSeconds: 600,
      deliveryMode: "dev_console",
    }),
  ),
  http.post("http://api.test/leads/otp/verify", () =>
    HttpResponse.json({
      verified: true,
      email: "lead@example.com",
      verifiedVia: "otp",
      prefill: { fullName: "Asha Nair", phone: null },
      verificationToken: "verify-tok",
    }),
  ),
  http.post("http://api.test/leads/verify-google", () =>
    HttpResponse.json({
      verified: true,
      email: "lead@gmail.com",
      verifiedVia: "google",
      prefill: { fullName: "Asha Nair", phone: null },
      verificationToken: "google-verify-tok",
    }),
  ),
  http.post("http://api.test/leads/part1", () =>
    HttpResponse.json(
      {
        inquiryId: "11111111-1111-4111-8111-111111111111",
        leadToken: "lead-owner-tok",
        submittedAt: "2026-12-28T13:30:00.000Z",
        part2Completed: false,
      },
      { status: 201 },
    ),
  ),
  http.patch("http://api.test/leads/:id/part2", ({ params }) =>
    HttpResponse.json({
      inquiryId: params.id,
      part2Completed: true,
      updatedAt: "2026-12-28T13:35:00.000Z",
    }),
  ),
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

it("can mock the API contract through MSW", async () => {
  const response = await fetch("http://api.test/health");
  expect(await response.json()).toEqual({ status: "ok" });
});

it("can verify the unauthenticated session contract", async () => {
  const response = await fetch("http://api.test/api/auth/get-session");
  expect(await response.json()).toEqual({
    authenticated: false,
    principal: null,
  });
});

it("can mock a denied login entrypoint", async () => {
  const response = await fetch("http://api.test/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: "scholar@example.com",
      password: "long-secure-password",
      turnstileToken: "test-token",
    }),
  });
  expect(response.status).toBe(401);
});

it("can mock the 2FA challenge status and backup recovery contracts", async () => {
  const challengeResponse = await fetch("http://api.test/auth/totp/challenge");
  expect(await challengeResponse.json()).toEqual({ pending: true });

  const recoveryResponse = await fetch("http://api.test/auth/totp/recovery", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code: "mYjoA-4DCrI",
      turnstileToken: "test-token",
    }),
  });
  expect(recoveryResponse.status).toBe(200);
  expect(await recoveryResponse.json()).toEqual({ token: "session-token" });
});

it("can mock programmes and cohorts API contracts", async () => {
  const progResponse = await fetch("http://api.test/programmes");
  expect(progResponse.status).toBe(200);
  const progData = (await progResponse.json()) as {
    programmes: Array<{ slug: string }>;
  };
  expect(progData.programmes[0]?.slug).toBe("phd-crest");

  const cohortResponse = await fetch("http://api.test/cohorts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ season: "autumn", year: 2027, capacity: 12 }),
  });
  expect(cohortResponse.status).toBe(201);
  const cohortData = (await cohortResponse.json()) as { name: string };
  expect(cohortData.name).toBe("Autumn 2027");
});

it("can mock applications and students API contracts", async () => {
  const appsRes = await fetch("http://api.test/applications");
  expect(appsRes.status).toBe(200);
  const appsData = (await appsRes.json()) as {
    applications: Array<{ status: string }>;
  };
  expect(appsData.applications[0]?.status).toBe("received");

  const studentsRes = await fetch("http://api.test/students");
  expect(studentsRes.status).toBe(200);
  const studentsData = (await studentsRes.json()) as {
    students: Array<{ studentCode: string }>;
  };
  expect(studentsData.students[0]?.studentCode).toBe("ISC-2026-0001");
});

it("can mock Phase 2C sessions, Meet links, notes, calendar, and workload contracts", async () => {
  const sessionsRes = await fetch("http://api.test/sessions");
  expect(sessionsRes.status).toBe(200);
  const sessionsData = (await sessionsRes.json()) as {
    items: Array<{ sessionLabel: string; joinState: string }>;
  };
  expect(sessionsData.items[0]?.sessionLabel).toBe("S-01");

  const meetRes = await fetch("http://api.test/sessions/sess-1/meet-url", {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ meetUrl: "https://meet.google.com/abc-defg-hij" }),
  });
  expect(meetRes.status).toBe(200);

  const notesRes = await fetch("http://api.test/sessions/sess-1/notes");
  const notesData = (await notesRes.json()) as Record<string, unknown>;
  expect("internalNotes" in notesData).toBe(false);

  const calRes = await fetch(
    "http://api.test/sessions/calendar?year=2026&month=10",
  );
  const calData = (await calRes.json()) as {
    items: Array<{ colourKey: string }>;
  };
  expect(calData.items[0]?.colourKey).toBe("blue");

  const workloadRes = await fetch("http://api.test/sessions/workload");
  const workloadData = (await workloadRes.json()) as {
    self: { totalStudents: number };
  };
  expect(workloadData.self.totalStudents).toBe(4);
});

it("can mock Phase 2D documents, recycle bin, achievements, vault, and phase-action contracts", async () => {
  const docsRes = await fetch("http://api.test/documents");
  expect(docsRes.status).toBe(200);
  const docsData = (await docsRes.json()) as {
    documents: Array<{ fileType: string; visibleToStudent: boolean }>;
  };
  expect(docsData.documents[0]?.fileType).toBe("pdf");

  const binRes = await fetch("http://api.test/documents/recycle-bin");
  expect(binRes.status).toBe(200);
  const binData = (await binRes.json()) as {
    documents: Array<{ daysRemaining: number }>;
  };
  expect(binData.documents[0]?.daysRemaining).toBe(12);

  const achRes = await fetch("http://api.test/achievements");
  expect(achRes.status).toBe(200);

  const vaultRes = await fetch("http://api.test/scholar-vault");
  expect(vaultRes.status).toBe(200);

  const phaseRes = await fetch(
    "http://api.test/students/stu-1/enrolments/enrol-1/phase-action",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "revisit",
        targetPhaseId: "p0",
        reason: "Student needed more clarity on career direction before P1.",
      }),
    },
  );
  expect(phaseRes.status).toBe(200);
});

it("can mock Phase 2E payments, notifications, assessments, dashboard, and admin users contracts", async () => {
  const payRes = await fetch("http://api.test/payments");
  expect(payRes.status).toBe(200);
  const payData = (await payRes.json()) as {
    records: Array<{ invoiceNo: string }>;
  };
  expect(payData.records[0]?.invoiceNo).toBe("INV-2026-0041-A");

  const notifRes = await fetch("http://api.test/notifications");
  expect(notifRes.status).toBe(200);

  const assRes = await fetch("http://api.test/assessments");
  expect(assRes.status).toBe(200);

  const dashRes = await fetch("http://api.test/dashboard/home");
  expect(dashRes.status).toBe(200);

  const usersRes = await fetch("http://api.test/admin/users");
  expect(usersRes.status).toBe(200);
});

it("can mock homepage lead questionnaire OTP, Google, Part 1, and Part 2 contracts", async () => {
  const otpReq = await fetch("http://api.test/leads/otp/request", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "lead@example.com", turnstileToken: "ok" }),
  });
  expect(otpReq.status).toBe(200);
  expect(await otpReq.json()).toMatchObject({ sent: true });

  const otpVerify = await fetch("http://api.test/leads/otp/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "lead@example.com", code: "123456" }),
  });
  expect(otpVerify.status).toBe(200);
  expect(await otpVerify.json()).toMatchObject({
    verified: true,
    verifiedVia: "otp",
  });

  const googleVerify = await fetch("http://api.test/leads/verify-google", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: "id-token", turnstileToken: "ok" }),
  });
  expect(googleVerify.status).toBe(200);
  expect(await googleVerify.json()).toMatchObject({
    verified: true,
    verifiedVia: "google",
  });

  const part1 = await fetch("http://api.test/leads/part1", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      verificationToken: "verify-tok",
      fullName: "Asha Nair",
      phone: "9876543210",
      consentAccepted: true,
    }),
  });
  expect(part1.status).toBe(201);
  const part1Data = (await part1.json()) as {
    inquiryId: string;
    leadToken: string;
  };

  const part2 = await fetch(
    `http://api.test/leads/${part1Data.inquiryId}/part2`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        leadToken: part1Data.leadToken,
        priorActions: ["Started reading in my area of interest"],
        discoveryCallInterest: "Yes, Definitely",
        referralSource: "Linkedin",
      }),
    },
  );
  expect(part2.status).toBe(200);
  expect(await part2.json()).toMatchObject({ part2Completed: true });
});
