import { describe, expect, it } from "vitest";
import { HealthResponseSchema } from "./health.js";

describe("HealthResponseSchema", () => {
  it("accepts the API health response", () => {
    expect(HealthResponseSchema.parse({ status: "ok" })).toEqual({
      status: "ok",
    });
  });

  it("rejects non-OK health responses", () => {
    expect(HealthResponseSchema.safeParse({ status: "degraded" }).success).toBe(
      false,
    );
  });
});
