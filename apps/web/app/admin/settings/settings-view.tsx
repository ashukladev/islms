"use client";

import type {
  AdminUserDto,
  AdminUsersListResponse,
  ProvisionAdminUserResponse,
  UserRole,
} from "@incepto/contracts";
import { type FormEvent, useState } from "react";

export function SettingsView({
  initialUsers,
  currentPrincipalId,
}: {
  initialUsers: AdminUserDto[];
  currentPrincipalId: string;
}) {
  const [users, setUsers] = useState<AdminUserDto[]>(initialUsers);
  const [name, setName] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [role, setRole] = useState<UserRole>("mentor");
  const [provisionedCreds, setProvisionedCreds] = useState<{
    email: string;
    temporaryPassword: string;
  } | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/app/admin/users", { credentials: "include" });
    if (res.ok) {
      const data = (await res.json()) as AdminUsersListResponse;
      setUsers(data.users);
    }
  }

  async function handleProvision(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    setProvisionedCreds(null);
    try {
      const res = await fetch("/api/app/admin/users", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, role }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(body?.message ?? "Failed to provision user.");
      }
      const result = (await res.json()) as ProvisionAdminUserResponse;
      setProvisionedCreds({
        email: result.user.email,
        temporaryPassword: result.temporaryPassword,
      });
      setName("");
      setEmail("");
      setStatusMessage(
        `Provisioned ${result.user.name} (${result.user.role}).`,
      );
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Provisioning failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleRoleChange(userId: string, nextRole: UserRole) {
    setBusy(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/app/admin/users/${userId}/role`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      if (!res.ok) {
        throw new Error("Failed to update user role.");
      }
      setStatusMessage("Updated user role.");
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Role update failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleSuspend(user: AdminUserDto) {
    setBusy(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/app/admin/users/${user.id}/status`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ suspended: !user.suspended }),
      });
      if (!res.ok) {
        throw new Error("Failed to update user status.");
      }
      setStatusMessage(
        user.suspended
          ? `Reactivated ${user.email}.`
          : `Deactivated ${user.email} and revoked active sessions.`,
      );
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Status update failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleResetTotp(user: AdminUserDto) {
    setBusy(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/app/admin/users/${user.id}/reset-totp`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Failed to reset TOTP.");
      }
      setStatusMessage(
        `Reset TOTP 2FA for ${user.email}. They must re-enroll on next login.`,
      );
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "TOTP reset failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {errorMessage ? (
        <div className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-900">
          {errorMessage}
        </div>
      ) : null}
      {statusMessage ? (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">
          {statusMessage}
        </div>
      ) : null}

      {provisionedCreds ? (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 space-y-1">
          <p className="font-bold">
            One-Time Temporary Credentials (save now — not stored in plaintext):
          </p>
          <p>
            Email: <code>{provisionedCreds.email}</code> · Temporary Password:{" "}
            <code>{provisionedCreds.temporaryPassword}</code>
          </p>
        </div>
      ) : null}

      <form
        onSubmit={(e) => void handleProvision(e)}
        className="surface-card space-y-4"
      >
        <h2 className="text-base font-bold text-[var(--brand-navy)]">
          Provision Staff or Scholar Account (§30D)
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          <label className="block text-xs font-semibold">
            Full Name *
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold">
            Email *
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            />
          </label>
          <label className="block text-xs font-semibold">
            Role *
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            >
              <option value="mentor">Mentor</option>
              <option value="admin">Administrator</option>
              <option value="student">Student</option>
            </select>
          </label>
        </div>
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-[var(--brand-navy)] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
        >
          Provision User
        </button>
      </form>

      <section className="surface-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--ink-secondary)]">
              <th className="py-2 pr-4">Name</th>
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Role</th>
              <th className="py-2 pr-4">2FA</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const isSelf = u.id === currentPrincipalId;
              return (
                <tr
                  key={u.id}
                  className="border-b border-[var(--border-subtle)]/60"
                >
                  <td className="py-3 pr-4 font-semibold text-[var(--brand-navy)]">
                    {u.name}
                  </td>
                  <td className="py-3 pr-4 text-xs">{u.email}</td>
                  <td className="py-3 pr-4">
                    <select
                      disabled={busy || isSelf}
                      value={u.role}
                      onChange={(e) =>
                        void handleRoleChange(u.id, e.target.value as UserRole)
                      }
                      className="rounded border bg-white px-2 py-1 text-xs font-semibold disabled:opacity-50"
                    >
                      <option value="student">student</option>
                      <option value="mentor">mentor</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {u.twoFactorEnabled ? "Enabled" : "Not enrolled"}
                  </td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        u.suspended
                          ? "bg-rose-100 text-rose-900"
                          : "bg-emerald-100 text-emerald-900"
                      }`}
                    >
                      {u.suspended ? "Deactivated" : "Active"}
                    </span>
                  </td>
                  <td className="py-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy || isSelf}
                      onClick={() => void handleToggleSuspend(u)}
                      className="rounded border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-semibold disabled:opacity-50"
                    >
                      {u.suspended ? "Reactivate" : "Deactivate"}
                    </button>
                    {u.twoFactorEnabled ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleResetTotp(u)}
                        className="rounded border border-amber-400 px-2.5 py-1 text-xs font-semibold text-amber-900"
                      >
                        Reset 2FA
                      </button>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
