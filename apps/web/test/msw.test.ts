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
