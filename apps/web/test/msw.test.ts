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
