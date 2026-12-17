import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import type { parseApiEnv } from "@incepto/config/env";
import {
  accounts,
  auditLogs,
  createDatabase,
  type Database,
  seedAcademicCatalogue,
  users,
} from "@incepto/db";
import { hashPassword } from "better-auth/crypto";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";

export type ApiEnv = ReturnType<typeof parseApiEnv>;

export interface BootstrapAdminResult {
  created: boolean;
  reason: "created" | "not-configured" | "admin-exists" | "email-exists";
}

function resolveMigrationsFolder(): string {
  const fromCwd = path.resolve(process.cwd(), "packages/db/migrations");
  if (existsSync(fromCwd)) {
    return fromCwd;
  }
  const fromModule = path.resolve(
    import.meta.dirname,
    "../../../packages/db/migrations",
  );
  if (existsSync(fromModule)) {
    return fromModule;
  }
  throw new Error(
    `Drizzle migrations folder not found (checked ${fromCwd} and ${fromModule}).`,
  );
}

export async function bootstrapInitialAdmin(
  db: Database,
  env: Pick<
    ApiEnv,
    | "BOOTSTRAP_ADMIN_EMAIL"
    | "BOOTSTRAP_ADMIN_PASSWORD"
    | "BOOTSTRAP_ADMIN_NAME"
  >,
): Promise<BootstrapAdminResult> {
  if (!env.BOOTSTRAP_ADMIN_EMAIL || !env.BOOTSTRAP_ADMIN_PASSWORD) {
    return { created: false, reason: "not-configured" };
  }

  const [existingAdmin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, "admin"))
    .limit(1);

  if (existingAdmin) {
    return { created: false, reason: "admin-exists" };
  }

  const [existingEmail] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, env.BOOTSTRAP_ADMIN_EMAIL))
    .limit(1);

  if (existingEmail) {
    console.warn(
      `[startup] Skipping initial admin bootstrap: ${env.BOOTSTRAP_ADMIN_EMAIL} already exists with a non-admin role.`,
    );
    return { created: false, reason: "email-exists" };
  }

  const userId = randomUUID();
  const passwordHash = await hashPassword(env.BOOTSTRAP_ADMIN_PASSWORD);
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx.insert(users).values({
      id: userId,
      name: env.BOOTSTRAP_ADMIN_NAME,
      email: env.BOOTSTRAP_ADMIN_EMAIL as string,
      emailVerified: true,
      role: "admin",
      twoFactorEnabled: false,
      banned: false,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(accounts).values({
      id: randomUUID(),
      accountId: userId,
      providerId: "credential",
      userId,
      password: passwordHash,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(auditLogs).values({
      id: randomUUID(),
      actorId: userId,
      actorRole: "admin",
      action: "auth.admin.bootstrapped",
      targetType: "user",
      targetId: userId,
      metadata: { source: "env-bootstrap" },
    });
  });

  console.info(
    `[startup] Created initial admin account (${env.BOOTSTRAP_ADMIN_EMAIL}); 2FA setup required on first login.`,
  );
  return { created: true, reason: "created" };
}

export async function runStartupBootstrap(env: ApiEnv): Promise<void> {
  const migrationsFolder = resolveMigrationsFolder();
  const database = createDatabase(env.DATABASE_URL);
  try {
    console.info(
      `[startup] Applying Drizzle migrations from ${migrationsFolder}...`,
    );
    await migrate(database.db, { migrationsFolder });
    await seedAcademicCatalogue(database.db);
    await bootstrapInitialAdmin(database.db, env);
  } finally {
    await database.close();
  }
}
