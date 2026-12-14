import type { UserRole } from "@incepto/contracts";
import { type Database, sessions, twoFactors, users } from "@incepto/db";
import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { eq } from "drizzle-orm";
import { AuditService } from "./audit/audit.service.js";
import type { BetterAuthInstance } from "./better-auth.js";
import { AUTH_DATABASE } from "./database.token.js";
import { BETTER_AUTH } from "./guards/auth.guard.js";

@Injectable()
export class AuthService {
  constructor(
    @Inject(AUTH_DATABASE) private readonly db: Database,
    @Inject(BETTER_AUTH) private readonly auth: BetterAuthInstance,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  async provisionAccount(input: {
    email: string;
    name: string;
    password: string;
    role: UserRole;
  }): Promise<{ id: string }> {
    const result = await this.auth.api.createUser({
      body: {
        email: input.email.trim().toLowerCase(),
        password: input.password,
        name: input.name.trim(),
        role: input.role,
        data: { emailVerified: true },
      },
    });
    if (!result?.user?.id) {
      throw new BadRequestException("Account could not be provisioned");
    }

    await this.audit.record({
      action: "auth.account.provisioned",
      targetType: "user",
      targetId: result.user.id,
      metadata: { role: input.role, publicSignup: false },
    });
    return { id: result.user.id };
  }

  async changeRole(input: {
    actor: { id: string; role: UserRole };
    userId: string;
    role: UserRole;
  }): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({ role: input.role, updatedAt: new Date() })
        .where(eq(users.id, input.userId));
      await tx.delete(sessions).where(eq(sessions.userId, input.userId));
    });

    await this.audit.record({
      actorId: input.actor.id,
      actorRole: input.actor.role,
      action: "auth.role.changed",
      targetType: "user",
      targetId: input.userId,
      metadata: { role: input.role },
    });
  }

  async suspendAccount(input: {
    actor: { id: string; role: UserRole };
    userId: string;
  }): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({
          banned: true,
          banReason: "Account suspended",
          banExpires: null,
          updatedAt: new Date(),
        })
        .where(eq(users.id, input.userId));
      await tx.delete(sessions).where(eq(sessions.userId, input.userId));
    });

    await this.audit.record({
      actorId: input.actor.id,
      actorRole: input.actor.role,
      action: "auth.account.suspended",
      targetType: "user",
      targetId: input.userId,
      metadata: { suspended: true },
    });
  }

  async unsuspendAccount(input: {
    actor: { id: string; role: UserRole };
    userId: string;
  }): Promise<void> {
    await this.db
      .update(users)
      .set({
        banned: false,
        banReason: null,
        banExpires: null,
        updatedAt: new Date(),
      })
      .where(eq(users.id, input.userId));

    await this.audit.record({
      actorId: input.actor.id,
      actorRole: input.actor.role,
      action: "auth.account.unsuspended",
      targetType: "user",
      targetId: input.userId,
      metadata: { suspended: false },
    });
  }

  async resetPassword(input: {
    userId: string;
    password: string;
  }): Promise<void> {
    await this.auth.api.setUserPassword({
      body: { userId: input.userId, newPassword: input.password },
    });
    await this.db.delete(sessions).where(eq(sessions.userId, input.userId));
  }

  async resetTotp(input: { userId: string }): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.delete(twoFactors).where(eq(twoFactors.userId, input.userId));
      await tx
        .update(users)
        .set({ twoFactorEnabled: false, updatedAt: new Date() })
        .where(eq(users.id, input.userId));
      await tx.delete(sessions).where(eq(sessions.userId, input.userId));
    });

    await this.audit.record({
      action: "auth.two_factor.reset",
      targetType: "user",
      targetId: input.userId,
      metadata: { success: true, operatorAction: true },
    });
  }
}
