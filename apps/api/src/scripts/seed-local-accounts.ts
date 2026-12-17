import "reflect-metadata";
import { parseApiEnv } from "@incepto/config/env";
import {
  accounts,
  createDatabase,
  seedAcademicCatalogue,
  users,
} from "@incepto/db";
import { and, eq } from "drizzle-orm";
import { CloudflareTurnstileAdapter } from "../modules/auth/adapters/cloudflare-turnstile.adapter.js";
import { AuditRepository } from "../modules/auth/audit/audit.repository.js";
import { AuditService } from "../modules/auth/audit/audit.service.js";
import { createBetterAuth } from "../modules/auth/better-auth.js";

const DEMO_PASSWORD = "InceptoDemo123!";

const demoAccounts = [
  {
    email: "student@incepto.local",
    name: "Local Student",
    role: "student" as const,
  },
  {
    email: "mentor@incepto.local",
    name: "Local Mentor",
    role: "mentor" as const,
  },
  {
    email: "admin@incepto.local",
    name: "Local Admin",
    role: "admin" as const,
  },
];

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Local demo account seeding is disabled in production.");
  }

  const env = parseApiEnv(process.env);
  const database = createDatabase(env.DATABASE_URL);
  const audit = new AuditService(new AuditRepository(database.db));
  const turnstile = new CloudflareTurnstileAdapter(
    env.TURNSTILE_SECRET_KEY ?? "",
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    env.LOCAL_TURNSTILE_BYPASS === "1",
    env.TURNSTILE_ENABLED === "1",
  );
  const auth = createBetterAuth({
    db: database.db,
    env,
    turnstile,
    audit,
  });

  for (const account of demoAccounts) {
    const [existing] = await database.db
      .select()
      .from(users)
      .where(eq(users.email, account.email))
      .limit(1);
    if (existing) {
      await database.db
        .update(users)
        .set({
          name: account.name,
          role: account.role,
          emailVerified: true,
          banned: false,
          banReason: null,
          banExpires: null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, existing.id));
      const authContext = await auth.$context;
      const passwordHash = await authContext.password.hash(DEMO_PASSWORD);
      await database.db
        .update(accounts)
        .set({ password: passwordHash, updatedAt: new Date() })
        .where(
          and(
            eq(accounts.userId, existing.id),
            eq(accounts.providerId, "credential"),
          ),
        );
      process.stdout.write(`Verified ${account.role}: ${account.email}\n`);
      continue;
    }

    await auth.api.createUser({
      body: {
        email: account.email,
        password: DEMO_PASSWORD,
        name: account.name,
        role: account.role,
        data: { emailVerified: true },
      },
    });
    process.stdout.write(`Seeded ${account.role}: ${account.email}\n`);
  }

  await seedAcademicCatalogue(database.db);
  process.stdout.write("Seeded canonical PhD & DBA academic catalogue\n");

  await database.close();
}

void main().catch((error) => {
  const message =
    error instanceof Error && error.message
      ? error.message
      : String(error || "Local account seeding failed");
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});
