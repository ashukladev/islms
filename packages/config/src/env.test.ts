import { describe, expect, it } from "vitest";
import { parseApiEnv, parseWebEnv } from "./env.js";

describe("environment validation", () => {
  it("requires a valid TCP port", () => {
    expect(parseApiEnv({ API_PORT: "3001" }).API_PORT).toBe(3001);
    for (const value of [undefined, "", "0", "65536", "1.5", "abc"]) {
      expect(() => parseApiEnv({ API_PORT: value })).toThrow();
    }
  });

  it("requires an absolute HTTP(S) site URL", () => {
    expect(parseWebEnv({ SITE_URL: "http://localhost:3000" }).SITE_URL).toBe(
      "http://localhost:3000",
    );
    expect(parseWebEnv({ SITE_URL: "https://example.com" }).SITE_URL).toBe(
      "https://example.com",
    );
    for (const value of [undefined, "", "/relative", "ftp://example.com"]) {
      expect(() => parseWebEnv({ SITE_URL: value })).toThrow();
    }
  });
});
