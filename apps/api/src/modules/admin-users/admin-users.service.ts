import { randomBytes, randomUUID } from "node:crypto";
import type {
  AdminUserDto,
  AdminUsersListResponse,
  Principal,
  ProvisionAdminUserRequest,
  ProvisionAdminUserResponse,
  UserRole,
} from "@incepto/contracts";
import {
  accounts,
  type Database,
  sessions,
  twoFactors,
  users,
} from "@incepto/db";
import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { hashPassword } from "better-auth/crypto";
import { desc, eq } from "drizzle-orm";
import { AuditService } from "../auth/audit/audit.service.js";
import { AUTH_DATABASE } from "../auth/database.token.js";

function toDto(row: {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  twoFactorEnabled: boolean;
  banned: boolean;
  createdAt: Date;
}): AdminUserDto {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    twoFactorEnabled: row.twoFactorEnabled,
    suspended: row.banned,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class AdminUsersService {
  constructor(
    @Inject(AUTH_DATABASE) private readonly db: Database,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  async listUsers(): Promise<AdminUsersListResponse> {
    const rows = await this.db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        twoFactorEnabled: users.twoFactorEnabled,
        banned: users.banned,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt));

    return {
      users: rows.map(toDto),
      total: rows.length,
    };
  }

  async provisionUser(
    input: ProvisionAdminUserRequest,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<ProvisionAdminUserResponse> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const [existing] = await this.db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    if (existing) {
      throw new ConflictException(
        `A user with email ${normalizedEmail} already exists.`,
      );
    }

    const userId = randomUUID();
    const temporaryPassword = randomBytes(12).toString("base64url");
    const passwordHash = await hashPassword(temporaryPassword);
    const now = new Date();

    const [created] = await this.db.transaction(async (tx) => {
      const [insertedUser] = await tx
        .insert(users)
        .values({
          id: userId,
          name: input.name.trim(),
          email: normalizedEmail,
          emailVerified: true,
          role: input.role,
          twoFactorEnabled: false,
          banned: false,
          createdAt: now,
          updatedAt: now,
        })
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          twoFactorEnabled: users.twoFactorEnabled,
          banned: users.banned,
          createdAt: users.createdAt,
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

      return [insertedUser];
    });

    if (!created) {
      throw new Error("Failed to provision user.");
    }

    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "admin.user.provisioned",
      targetType: "user",
      targetId: created.id,
      metadata: {
        role: created.role,
      },
    });

    return {
      user: toDto(created),
      temporaryPassword,
    };
  }

  async updateRole(
    targetUserId: string,
    role: UserRole,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<AdminUserDto> {
    if (targetUserId === actor.id && role !== "admin") {
      throw new BadRequestException(
        "Administrators cannot demote their own active account.",
      );
    }

    const [updated] = await this.db
      .update(users)
      .set({ role, updatedAt: new Date() })
      .where(eq(users.id, targetUserId))
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        twoFactorEnabled: users.twoFactorEnabled,
        banned: users.banned,
        createdAt: users.createdAt,
      });

    if (!updated) {
      throw new NotFoundException(`User ${targetUserId} not found.`);
    }

    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "admin.user.role_updated",
      targetType: "user",
      targetId: targetUserId,
      metadata: { role },
    });

    return toDto(updated);
  }

  async updateStatus(
    targetUserId: string,
    suspended: boolean,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<AdminUserDto> {
    if (targetUserId === actor.id && suspended) {
      throw new BadRequestException(
        "Administrators cannot suspend their own active account.",
      );
    }

    const [updated] = await this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(users)
        .set({ banned: suspended, updatedAt: new Date() })
        .where(eq(users.id, targetUserId))
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          twoFactorEnabled: users.twoFactorEnabled,
          banned: users.banned,
          createdAt: users.createdAt,
        });

      if (row && suspended) {
        await tx.delete(sessions).where(eq(sessions.userId, targetUserId));
      }

      return [row];
    });

    if (!updated) {
      throw new NotFoundException(`User ${targetUserId} not found.`);
    }

    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: suspended ? "admin.user.suspended" : "admin.user.reactivated",
      targetType: "user",
      targetId: targetUserId,
      metadata: { suspended },
    });

    return toDto(updated);
  }

  async resetTotp(
    targetUserId: string,
    actor: Pick<Principal, "id" | "role">,
  ): Promise<AdminUserDto> {
    const [updated] = await this.db.transaction(async (tx) => {
      await tx.delete(twoFactors).where(eq(twoFactors.userId, targetUserId));
      await tx.delete(sessions).where(eq(sessions.userId, targetUserId));
      return tx
        .update(users)
        .set({ twoFactorEnabled: false, updatedAt: new Date() })
        .where(eq(users.id, targetUserId))
        .returning({
          id: users.id,
          name: users.name,
          email: users.email,
          role: users.role,
          twoFactorEnabled: users.twoFactorEnabled,
          banned: users.banned,
          createdAt: users.createdAt,
        });
    });

    if (!updated) {
      throw new NotFoundException(`User ${targetUserId} not found.`);
    }

    await this.audit.record({
      actorId: actor.id,
      actorRole: actor.role,
      action: "admin.user.totp_reset",
      targetType: "user",
      targetId: targetUserId,
    });

    return toDto(updated);
  }
}
