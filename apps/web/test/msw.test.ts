import { HttpResponse, http } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";

const server = setupServer(
  http.get("http://api.test/health", () => HttpResponse.json({ status: "ok" })),
);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

it("can mock the API contract through MSW", async () => {
  const response = await fetch("http://api.test/health");
  expect(await response.json()).toEqual({ status: "ok" });
});
