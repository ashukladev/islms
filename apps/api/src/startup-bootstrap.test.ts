import type { Database } from "@incepto/db";
import { describe, expect, it } from "vitest";
import { bootstrapInitialAdmin } from "./startup-bootstrap.js";

function createFakeBootstrapDb(options: {
  existingAdmin?: { id: string } | null;
  existingEmail?: { id: string } | null;
}) {
  const inserted: Array<Record<string, unknown>> = [];
  let selectCall = 0;

  const db = {
    select() {
      selectCall += 1;
      const callIndex = selectCall;
      return {
        from() {
          return {
            where() {
              return {
                async limit() {
                  if (callIndex === 1) {
                    return options.existingAdmin ? [options.existingAdmin] : [];
                  }
                  return options.existingEmail ? [options.existingEmail] : [];
                },
              };
            },
          };
        },
      };
    },
    async transaction<T>(fn: (tx: Database) => Promise<T>): Promise<T> {
      const tx = {
        insert() {
          return {
            async values(row: Record<string, unknown>) {
              inserted.push(row);
            },
          };
        },
      } as unknown as Database;
      return fn(tx);
    },
  } as unknown as Database;

  return { db, inserted };
}

describe("bootstrapInitialAdmin", () => {
  it("skips when bootstrap env vars are not configured", async () => {
    const { db } = createFakeBootstrapDb({});
    await expect(
      bootstrapInitialAdmin(db, {
        BOOTSTRAP_ADMIN_EMAIL: undefined,
        BOOTSTRAP_ADMIN_PASSWORD: undefined,
        BOOTSTRAP_ADMIN_NAME: "Incepto Administrator",
      }),
    ).resolves.toEqual({ created: false, reason: "not-configured" });
  });

  it("skips when an admin already exists", async () => {
    const { db, inserted } = createFakeBootstrapDb({
      existingAdmin: { id: "admin-1" },
    });
    await expect(
      bootstrapInitialAdmin(db, {
        BOOTSTRAP_ADMIN_EMAIL: "admin@ashukla.dev",
        BOOTSTRAP_ADMIN_PASSWORD: "SuperStrongPassword123!",
        BOOTSTRAP_ADMIN_NAME: "Ashukla Admin",
      }),
    ).resolves.toEqual({ created: false, reason: "admin-exists" });
    expect(inserted).toHaveLength(0);
  });

  it("skips when email already exists under a non-admin role", async () => {
    const { db, inserted } = createFakeBootstrapDb({
      existingAdmin: null,
      existingEmail: { id: "user-2" },
    });
    await expect(
      bootstrapInitialAdmin(db, {
        BOOTSTRAP_ADMIN_EMAIL: "mentor@ashukla.dev",
        BOOTSTRAP_ADMIN_PASSWORD: "SuperStrongPassword123!",
        BOOTSTRAP_ADMIN_NAME: "Ashukla Admin",
      }),
    ).resolves.toEqual({ created: false, reason: "email-exists" });
    expect(inserted).toHaveLength(0);
  });

  it("creates initial admin, credential account, and audit log when 0 admins exist", async () => {
    const { db, inserted } = createFakeBootstrapDb({
      existingAdmin: null,
      existingEmail: null,
    });
    await expect(
      bootstrapInitialAdmin(db, {
        BOOTSTRAP_ADMIN_EMAIL: "admin@ashukla.dev",
        BOOTSTRAP_ADMIN_PASSWORD: "SuperStrongPassword123!",
        BOOTSTRAP_ADMIN_NAME: "Ashukla Admin",
      }),
    ).resolves.toEqual({ created: true, reason: "created" });

    expect(inserted).toHaveLength(3);
    expect(inserted[0]).toMatchObject({
      email: "admin@ashukla.dev",
      name: "Ashukla Admin",
      role: "admin",
      emailVerified: true,
      twoFactorEnabled: false,
      banned: false,
    });
    expect(inserted[1]).toMatchObject({
      providerId: "credential",
    });
    expect(typeof inserted[1]?.password).toBe("string");
    expect(inserted[1]?.password).not.toBe("SuperStrongPassword123!");
    expect(inserted[2]).toMatchObject({
      action: "auth.admin.bootstrapped",
      actorRole: "admin",
    });
  });
});
