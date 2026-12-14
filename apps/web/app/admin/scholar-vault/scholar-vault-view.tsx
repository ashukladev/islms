"use client";

import type {
  DocumentDto,
  ScholarVaultItemDto,
  StudentSummaryDto,
} from "@incepto/contracts";
import Link from "next/link";
import { type FormEvent, useMemo, useState } from "react";

export function ScholarVaultView({
  initialItems,
  students,
  documents,
}: {
  initialItems: ScholarVaultItemDto[];
  students: StudentSummaryDto[];
  documents: DocumentDto[];
}) {
  const [items, setItems] = useState<ScholarVaultItemDto[]>(initialItems);
  const [studentId, setStudentId] = useState<string>(students[0]?.id ?? "");
  const [documentId, setDocumentId] = useState<string>("");
  const [title, setTitle] = useState<string>("");
  const [noteText, setNoteText] = useState<string>("");
  const [filterStudentId, setFilterStudentId] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const studentDocs = useMemo(
    () => documents.filter((d) => d.studentId === studentId),
    [documents, studentId],
  );

  const visibleItems = useMemo(() => {
    if (!filterStudentId) return items;
    return items.filter((item) => item.studentId === filterStudentId);
  }, [items, filterStudentId]);

  async function refreshVault() {
    const res = await fetch("/api/app/scholar-vault", {
      credentials: "include",
    });
    if (res.ok) {
      const data = (await res.json()) as { items: ScholarVaultItemDto[] };
      setItems(data.items);
    }
  }

  async function handleAdd(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const res = await fetch("/api/app/scholar-vault", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studentId,
          documentId: documentId || null,
          title,
          noteText: noteText.trim() ? noteText.trim() : null,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(body?.message ?? "Failed to add Scholar Vault item.");
      }

      setTitle("");
      setNoteText("");
      setDocumentId("");
      setStatusMessage("Added output to Scholar Vault.");
      await refreshVault();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to add item.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove(id: string) {
    setBusy(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/app/scholar-vault/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Failed to remove Scholar Vault item.");
      }
      setStatusMessage("Removed item from Scholar Vault.");
      await refreshVault();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Remove failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/documents"
            className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--brand-navy)]"
          >
            Documents (§11A)
          </Link>
          <Link
            href="/admin/achievements"
            className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--brand-navy)]"
          >
            Achievements (§20C)
          </Link>
          <Link
            href="/admin/scholar-vault"
            className="rounded-lg bg-[var(--brand-navy)] px-3 py-1.5 text-xs font-bold text-white"
          >
            Scholar Vault (§20C)
          </Link>
        </div>

        <select
          aria-label="Filter by student"
          value={filterStudentId}
          onChange={(e) => setFilterStudentId(e.target.value)}
          className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-semibold"
        >
          <option value="">All Students</option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.fullName} ({s.studentCode})
            </option>
          ))}
        </select>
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

      <form
        onSubmit={(e) => void handleAdd(e)}
        className="surface-card space-y-4"
      >
        <h2 className="text-base font-bold text-[var(--brand-navy)]">
          Promote Output to Scholar Vault (§20C)
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          <label className="block text-xs font-semibold">
            Student *
            <select
              required
              value={studentId}
              onChange={(e) => {
                setStudentId(e.target.value);
                setDocumentId("");
              }}
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            >
              <option value="">Select student…</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.studentCode})
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold">
            Output Title *
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Career Goals Statement"
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            />
          </label>

          <label className="block text-xs font-semibold">
            Linked Document (optional)
            <select
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            >
              <option value="">None (Note only)</option>
              {studentDocs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.fileName}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold">
            Curated Note / Summary (required if no document)
            <input
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Key output summary or mentor note…"
              className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={busy || !studentId || !title.trim()}
          className="rounded-lg bg-[var(--brand-navy)] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
        >
          {busy ? "Saving…" : "Add to Scholar Vault"}
        </button>
      </form>

      <section className="surface-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--ink-secondary)]">
              <th className="py-2 pr-4">Title</th>
              <th className="py-2 pr-4">Student</th>
              <th className="py-2 pr-4">Document / Note</th>
              <th className="py-2 pr-4">Added By</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleItems.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="py-6 text-center text-xs text-[var(--ink-secondary)]"
                >
                  No Scholar Vault outputs curated yet.
                </td>
              </tr>
            ) : (
              visibleItems.map((item) => (
                <tr
                  key={item.id}
                  className="border-b border-[var(--border-subtle)]/60"
                >
                  <td className="py-3 pr-4 font-semibold text-[var(--brand-navy)]">
                    {item.title}
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {item.studentName} ({item.studentCode})
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {item.documentFileName ? (
                      <a
                        href={`/api/app/documents/${item.documentId}/download`}
                        className="font-semibold text-[var(--brand-teal)] underline"
                      >
                        {item.documentFileName}
                      </a>
                    ) : null}
                    {item.noteText ? (
                      <p className="text-[var(--ink-secondary)]">
                        {item.noteText}
                      </p>
                    ) : null}
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {item.addedByName ?? "Staff"}
                  </td>
                  <td className="py-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRemove(item.id)}
                      className="rounded border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
