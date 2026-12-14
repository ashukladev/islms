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
