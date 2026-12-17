import "reflect-metadata";
import { stdin, stdout } from "node:process";
import { createInterface } from "node:readline/promises";
import { parseApiEnv } from "@incepto/config/env";
import type { UserRole } from "@incepto/contracts";
import { createDatabase, sessions, twoFactors, users } from "@incepto/db";
import { eq } from "drizzle-orm";
import { CloudflareTurnstileAdapter } from "../modules/auth/adapters/cloudflare-turnstile.adapter.js";
import { AuditRepository } from "../modules/auth/audit/audit.repository.js";
import { AuditService } from "../modules/auth/audit/audit.service.js";
import { createBetterAuth } from "../modules/auth/better-auth.js";

const validRoles = new Set<UserRole>(["student", "mentor", "admin"]);

function abort(message: string): never {
  throw new Error(message);
}

async function prompt(label: string, hidden = false): Promise<string> {
  if (!stdin.isTTY) {
    abort("Operator commands require an interactive terminal.");
  }

  if (!hidden) {
    const readline = createInterface({ input: stdin, output: stdout });
    try {
      const value = (await readline.question(`${label}: `)).trim();
      if (!value) {
        abort(`${label} is required.`);
      }
      return value;
    } finally {
      readline.close();
    }
  }

  stdout.write(`${label}: `);
  if (!stdin.isRaw) {
    abort("Secure password input is unavailable.");
  }

  stdin.setRawMode(true);
  let value = "";
  try {
    while (true) {
      const chunk = await new Promise<Buffer>((resolve) =>
        stdin.once("data", resolve),
      );
      for (const byte of chunk) {
        if (byte === 3) {
          stdout.write("\n");
          abort("Operator command cancelled.");
        }
        if (byte === 13 || byte === 10) {
          stdout.write("\n");
          if (!value) {
            abort(`${label} is required.`);
          }
          return value;
        }
        if (byte === 127 || byte === 8) {
          if (value.length > 0) {
            value = value.slice(0, -1);
          }
          continue;
        }
        if (byte >= 32 && byte <= 126) {
          value += String.fromCharCode(byte);
        }
      }
    }
  } finally {
    stdin.setRawMode(false);
  }
}

void main().catch((error) => {
  const message =
    error instanceof Error ? error.message : "Operator command failed";
  process.stderr.write(`${message}\n`);
  process.exitCode = 1;
});

async function main(): Promise<void> {
  if (process.env.OPERATOR_MODE !== "1") {
    abort("Set OPERATOR_MODE=1 for operator commands.");
  }
  if (!stdin.isTTY) {
    abort("Operator commands require an interactive terminal.");
  }

  const env = parseApiEnv(process.env);
  const database = createDatabase(env.DATABASE_URL);
  const auditRepository = new AuditRepository(database.db);
  const audit = new AuditService(auditRepository);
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

  const action = process.argv[2];
  if (
    action !== "provision" &&
    action !== "reset-password" &&
    action !== "reset-totp" &&
    action !== "suspend" &&
    action !== "unsuspend" &&
    action !== "change-role"
  ) {
    abort(
      "Usage: operator:account <provision|reset-password|reset-totp|suspend|unsuspend|change-role>",
    );
  }

  if (action === "provision") {
    const name = await prompt("Full name");
    const email = await prompt("Email");
    const role = await prompt("Role (student, mentor, admin)");
    if (!validRoles.has(role as UserRole)) {
      abort("Role must be student, mentor, or admin.");
    }
    const password = await prompt("Initial password", true);
    const result = await auth.api.createUser({
      body: {
        email: email.trim().toLowerCase(),
        password,
        name: name.trim(),
        role: role as UserRole,
        data: { emailVerified: true },
      },
    });
    await audit.record({
      action: "auth.account.provisioned",
      targetType: "user",
      targetId: result.user.id,
      metadata: { role: role as UserRole, operatorAction: true },
    });
    process.stdout.write("Account provisioned.\n");
  } else {
    const userId = await prompt("User ID");
    if (action === "reset-password") {
      const password = await prompt("New password", true);
      await auth.api.setUserPassword({
        body: { userId, newPassword: password },
      });
      await database.db.delete(sessions).where(eq(sessions.userId, userId));
      await audit.record({
        action: "auth.password.reset",
        targetType: "user",
        targetId: userId,
        metadata: { operatorAction: true },
      });
      process.stdout.write("Password reset.\n");
    } else if (action === "reset-totp") {
      await database.db.transaction(async (tx) => {
        await tx.delete(twoFactors).where(eq(twoFactors.userId, userId));
        await tx
          .update(users)
          .set({ twoFactorEnabled: false, updatedAt: new Date() })
          .where(eq(users.id, userId));
        await tx.delete(sessions).where(eq(sessions.userId, userId));
      });
      await audit.record({
        action: "auth.two_factor.reset",
        targetType: "user",
        targetId: userId,
        metadata: { operatorAction: true },
      });
      process.stdout.write("TOTP reset.\n");
    } else if (action === "suspend" || action === "unsuspend") {
      const suspended = action === "suspend";
      await database.db.transaction(async (tx) => {
        await tx
          .update(users)
          .set({
            banned: suspended,
            banReason: suspended ? "Account suspended" : null,
            banExpires: null,
            updatedAt: new Date(),
          })
          .where(eq(users.id, userId));
        if (suspended) {
          await tx.delete(sessions).where(eq(sessions.userId, userId));
        }
      });
      await audit.record({
        action: suspended
          ? "auth.account.suspended"
          : "auth.account.unsuspended",
        targetType: "user",
        targetId: userId,
        metadata: { suspended, operatorAction: true },
      });
      process.stdout.write(
        suspended ? "Account suspended.\n" : "Account unsuspended.\n",
      );
    } else {
      const role = await prompt("Role (student, mentor, admin)");
      if (!validRoles.has(role as UserRole)) {
        abort("Role must be student, mentor, or admin.");
      }
      await database.db.transaction(async (tx) => {
        await tx
          .update(users)
          .set({ role: role as UserRole, updatedAt: new Date() })
          .where(eq(users.id, userId));
        await tx.delete(sessions).where(eq(sessions.userId, userId));
      });
      await audit.record({
        action: "auth.role.changed",
        targetType: "user",
        targetId: userId,
        metadata: { role: role as UserRole, operatorAction: true },
      });
      process.stdout.write("Role changed.\n");
    }
  }

  await database.close();
}
