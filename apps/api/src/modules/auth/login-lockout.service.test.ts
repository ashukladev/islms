import type { Database } from "@incepto/db";
import { describe, expect, it } from "vitest";
import { LoginLockoutService } from "./login-lockout.service.js";

interface StoredVerification {
  id: string;
  identifier: string;
  value: string;
  expiresAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

function createFakeLockoutDb() {
  let rows: StoredVerification[] = [];

  return {
    select() {
      return {
        from() {
          return {
            where() {
              return {
                orderBy() {
                  return {
                    async limit(count: number) {
                      return rows.slice(0, count);
                    },
                  };
                },
              };
            },
          };
        },
      };
    },
    delete() {
      return {
        async where() {
          rows = [];
        },
      };
    },
    insert() {
      return {
        async values(entry: StoredVerification) {
          rows = [entry];
        },
      };
    },
  } as unknown as Database;
}

describe("LoginLockoutService", () => {
  it("tracks up to 4 failures, locks on the 5th for 15 minutes, and resets after expiry or clear", async () => {
    const db = createFakeLockoutDb();
    const service = new LoginLockoutService(db, 5, 900);
    const t0 = new Date("2026-12-17T10:00:00.000Z");

    await expect(service.getStatus("Admin@Ashukla.dev", t0)).resolves.toEqual({
      locked: false,
      remainingSeconds: 0,
      attempts: 0,
    });

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      await expect(
        service.recordFailure("Admin@Ashukla.dev", t0),
      ).resolves.toEqual({
        locked: false,
        remainingSeconds: 0,
        attempts: attempt,
      });
    }

    await expect(
      service.recordFailure("admin@ashukla.dev", t0),
    ).resolves.toEqual({
      locked: true,
      remainingSeconds: 900,
      attempts: 5,
    });

    const tPlus5m = new Date(t0.getTime() + 5 * 60 * 1000);
    await expect(
      service.getStatus("admin@ashukla.dev", tPlus5m),
    ).resolves.toEqual({
      locked: true,
      remainingSeconds: 600,
      attempts: 5,
    });

    const tPlus16m = new Date(t0.getTime() + 16 * 60 * 1000);
    await expect(
      service.getStatus("admin@ashukla.dev", tPlus16m),
    ).resolves.toEqual({
      locked: false,
      remainingSeconds: 0,
      attempts: 0,
    });

    await service.recordFailure("admin@ashukla.dev", tPlus16m);
    await service.clear("admin@ashukla.dev");
    await expect(
      service.getStatus("admin@ashukla.dev", tPlus16m),
    ).resolves.toEqual({
      locked: false,
      remainingSeconds: 0,
      attempts: 0,
    });
  });
});
