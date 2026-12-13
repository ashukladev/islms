import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { afterEach, describe, expect, it } from "vitest";
import { HealthModule } from "./modules/health/health.module.js";

describe("API scaffold", () => {
  let app: Awaited<ReturnType<typeof NestFactory.create>> | undefined;

  afterEach(async () => {
    await app?.close();
  });

  it("does not expose unfinished admin routes", async () => {
    app = await NestFactory.create(HealthModule, { logger: false });
    await app.listen(0, "127.0.0.1");
    const response = await fetch(`${await app.getUrl()}/admin`);
    expect(response.status).toBe(404);
  });

  it("reports container health", async () => {
    app = await NestFactory.create(HealthModule, { logger: false });
    await app.listen(0, "127.0.0.1");
    const response = await fetch(`${await app.getUrl()}/health`);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
  });
});
