"use client";

import type { DocumentDto, StudentSummaryDto } from "@incepto/contracts";
import Link from "next/link";
import { type FormEvent, useMemo, useState } from "react";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function DocumentsView({
  initialDocuments,
  students,
  isAdmin,
}: {
  initialDocuments: DocumentDto[];
  students: StudentSummaryDto[];
  isAdmin: boolean;
}) {
  const [docs, setDocs] = useState<DocumentDto[]>(initialDocuments);
  const [filterStudentId, setFilterStudentId] = useState<string>("");
  const [uploadStudentId, setUploadStudentId] = useState<string>(
    students[0]?.id ?? "",
  );
  const [visibleToStudent, setVisibleToStudent] = useState<boolean>(true);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const visibleDocs = useMemo(() => {
    if (!filterStudentId) return docs;
    return docs.filter((d) => d.studentId === filterStudentId);
  }, [docs, filterStudentId]);

  async function refreshDocs() {
    const res = await fetch("/api/app/documents", { credentials: "include" });
    if (res.ok) {
      const data = (await res.json()) as { documents: DocumentDto[] };
      setDocs(data.documents);
    }
  }

  async function handleUpload(event: FormEvent) {
    event.preventDefault();
    if (!selectedFile || !uploadStudentId) {
      setErrorMessage("Please select a student and a file to upload.");
      return;
    }
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("studentId", uploadStudentId);
      formData.append("visibleToStudent", String(visibleToStudent));

      const res = await fetch("/api/app/documents/upload", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(body?.message ?? "Failed to upload document.");
      }

      setSelectedFile(null);
      setStatusMessage("Document uploaded securely.");
      await refreshDocs();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Upload failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleToggleVisibility(doc: DocumentDto) {
    setBusy(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/app/documents/${doc.id}/visibility`, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visibleToStudent: !doc.visibleToStudent }),
      });
      if (!res.ok) {
        throw new Error("Failed to update document visibility.");
      }
      await refreshDocs();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Visibility update failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleSoftDelete(doc: DocumentDto) {
    setBusy(true);
    setErrorMessage(null);
    try {
      const res = await fetch(`/api/app/documents/${doc.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!res.ok) {
        throw new Error("Failed to move document to Recycle Bin.");
      }
      setStatusMessage(`Moved "${doc.fileName}" to Recycle Bin.`);
      await refreshDocs();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Delete failed.",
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
            className="rounded-lg bg-[var(--brand-navy)] px-3 py-1.5 text-xs font-bold text-white"
          >
            Documents (§11A)
          </Link>
          {isAdmin ? (
            <Link
              href="/admin/documents/recycle-bin"
              className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--brand-navy)]"
            >
              Recycle Bin (§11B)
            </Link>
          ) : null}
          <Link
            href="/admin/achievements"
            className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--brand-navy)]"
          >
            Achievements (§20C)
          </Link>
          <Link
            href="/admin/scholar-vault"
            className="rounded-lg border border-[var(--border-subtle)] bg-white px-3 py-1.5 text-xs font-bold text-[var(--brand-navy)]"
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
        onSubmit={(e) => void handleUpload(e)}
        className="surface-card space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[var(--brand-navy)]">
              Upload Document (§11A)
            </h2>
            <p className="text-xs text-[var(--ink-secondary)]">
              PDF, DOCX, PPTX, XLSX (max 10MB) · JPG, PNG (max 25MB). Validated
              via server magic-byte inspection.
            </p>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <label className="block text-xs font-semibold">
            Student *
            <select
              required
              value={uploadStudentId}
              onChange={(e) => setUploadStudentId(e.target.value)}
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
            File *
            <input
              type="file"
              accept=".pdf,.docx,.pptx,.xlsx,.jpg,.jpeg,.png"
              onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              className="mt-1 w-full rounded border bg-white px-3 py-1.5 text-sm"
            />
          </label>

          <div className="flex items-end gap-4">
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={visibleToStudent}
                onChange={(e) => setVisibleToStudent(e.target.checked)}
              />
              Visible to Student
            </label>
            <button
              type="submit"
              disabled={busy}
              className="rounded-lg bg-[var(--brand-navy)] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
            >
              {busy ? "Uploading…" : "Upload Document"}
            </button>
          </div>
        </div>
      </form>

      <section className="surface-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--ink-secondary)]">
              <th className="py-2 pr-4">File Name</th>
              <th className="py-2 pr-4">Type</th>
              <th className="py-2 pr-4">Size</th>
              <th className="py-2 pr-4">Student</th>
              <th className="py-2 pr-4">Uploaded By</th>
              <th className="py-2 pr-4">Visible to Student</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {visibleDocs.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-6 text-center text-xs text-[var(--ink-secondary)]"
                >
                  No documents uploaded yet.
                </td>
              </tr>
            ) : (
              visibleDocs.map((doc) => (
                <tr
                  key={doc.id}
                  className="border-b border-[var(--border-subtle)]/60"
                >
                  <td className="py-3 pr-4 font-semibold text-[var(--brand-navy)]">
                    {doc.fileName}
                  </td>
                  <td className="py-3 pr-4 uppercase text-xs font-bold">
                    {doc.fileType}
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {formatBytes(doc.fileSizeBytes)}
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {doc.studentName} ({doc.studentCode})
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {doc.uploadedByName ?? "System"}
                  </td>
                  <td className="py-3 pr-4">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleToggleVisibility(doc)}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        doc.visibleToStudent
                          ? "bg-emerald-100 text-emerald-900"
                          : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {doc.visibleToStudent ? "Visible" : "Hidden"}
                    </button>
                  </td>
                  <td className="py-3 flex flex-wrap gap-2">
                    <a
                      href={`/api/app/documents/${doc.id}/download`}
                      className="rounded border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-navy)]"
                    >
                      Download
                    </a>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSoftDelete(doc)}
                      className="rounded border border-rose-300 px-2.5 py-1 text-xs font-semibold text-rose-700"
                    >
                      Delete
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
