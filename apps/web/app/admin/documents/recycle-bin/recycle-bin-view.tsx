"use client";

import type { DocumentDto } from "@incepto/contracts";
import Link from "next/link";
import { useState } from "react";

export function RecycleBinView({
  initialDocuments,
}: {
  initialDocuments: DocumentDto[];
}) {
  const [docs, setDocs] = useState<DocumentDto[]>(initialDocuments);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function refreshBin() {
    const res = await fetch("/api/app/documents/recycle-bin", {
      credentials: "include",
    });
    if (res.ok) {
      const data = (await res.json()) as { documents: DocumentDto[] };
      setDocs(data.documents);
    }
  }

  async function handleRestore(doc: DocumentDto) {
    setBusy(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/app/documents/${doc.id}/restore`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Failed to restore document.");
      }
      setStatusMessage(`Restored "${doc.fileName}".`);
      await refreshBin();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Restore failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleHardDelete(doc: DocumentDto) {
    setBusy(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/app/documents/${doc.id}/hard`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Failed to permanently delete document.");
      }
      setStatusMessage(`Permanently deleted "${doc.fileName}".`);
      await refreshBin();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Hard delete failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        <Link
          href="/admin/documents"
          className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--brand-navy)]"
        >
          ← Back to Documents
        </Link>
      </div>

      <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-950">
        <strong>Recycle Bin — 30-day retention.</strong> Files deleted more than
        30 days ago are automatically hard-deleted by a nightly cron job.
        Restore before then to recover.
      </div>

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

      <section className="surface-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--ink-secondary)]">
              <th className="py-2 pr-4">File Name</th>
              <th className="py-2 pr-4">Student</th>
              <th className="py-2 pr-4">Deleted By</th>
              <th className="py-2 pr-4">Deleted At</th>
              <th className="py-2 pr-4">Expires</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {docs.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="py-6 text-center text-xs text-[var(--ink-secondary)]"
                >
                  Recycle Bin is empty.
                </td>
              </tr>
            ) : (
              docs.map((doc) => {
                const days = doc.daysRemaining ?? 30;
                const isUrgent = days <= 14;
                return (
                  <tr
                    key={doc.id}
                    className="border-b border-[var(--border-subtle)]/60"
                  >
                    <td className="py-3 pr-4 font-semibold text-[var(--brand-navy)]">
                      {doc.fileName}
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      {doc.studentName} ({doc.studentCode})
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      {doc.deletedByName ?? "Admin"}
                    </td>
                    <td className="py-3 pr-4 text-xs">
                      {doc.deletedAt
                        ? new Date(doc.deletedAt).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          isUrgent
                            ? "bg-rose-100 text-rose-900"
                            : "bg-amber-100 text-amber-900"
                        }`}
                      >
                        {days} days left
                      </span>
                    </td>
                    <td className="py-3 flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRestore(doc)}
                        className="rounded border border-emerald-400 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                      >
                        Restore
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleHardDelete(doc)}
                        className="rounded border border-rose-400 px-2.5 py-1 text-xs font-semibold text-rose-800"
                      >
                        Hard Delete
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
