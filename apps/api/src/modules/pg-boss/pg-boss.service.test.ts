import { describe, expect, it } from "vitest";
import { PgBossService } from "./pg-boss.service.js";

describe("PgBossService", () => {
  it("skips starting in test environment and queues cron registrations safely", async () => {
    const service = new PgBossService();
    await service.onModuleInit();
    expect(service.isRunning()).toBe(false);

    await expect(
      service.registerCron("auto_archive", "0 2 * * *", async () => {}),
    ).resolves.toBeUndefined();

    await expect(
      service.registerWorker("leads.sync-google-sheet", async () => {}),
    ).resolves.toBeUndefined();

    await expect(
      service.enqueue("leads.sync-google-sheet", { inquiryId: "id-1" }),
    ).resolves.toBe(false);

    await expect(service.onModuleDestroy()).resolves.toBeUndefined();
  });
});
