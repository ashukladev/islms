"use client";

import type {
  PaymentListItemDto,
  PaymentMode,
  PaymentsOverviewResponse,
} from "@incepto/contracts";
import { type FormEvent, useState } from "react";

function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function PaymentsView({
  initialOverview,
}: {
  initialOverview: PaymentsOverviewResponse;
}) {
  const [overview, setOverview] =
    useState<PaymentsOverviewResponse>(initialOverview);
  const [target, setTarget] = useState<PaymentListItemDto | null>(null);
  const [amountPaid, setAmountPaid] = useState<string>("");
  const [paymentMode, setPaymentMode] = useState<PaymentMode>("bank_transfer");
  const [notes, setNotes] = useState<string>("");
  const [waive, setWaive] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/app/payments", { credentials: "include" });
    if (res.ok) {
      setOverview((await res.json()) as PaymentsOverviewResponse);
    }
  }

  function openRecord(item: PaymentListItemDto) {
    setTarget(item);
    setAmountPaid(String(item.amountDue));
    setPaymentMode(item.paymentMode ?? "bank_transfer");
    setNotes(item.notes ?? "");
    setWaive(false);
    setErrorMessage(null);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!target) return;
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/app/payments/${target.id}/record`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amountPaid: waive ? 0 : Number.parseInt(amountPaid, 10) || 0,
          paymentMode: waive ? undefined : paymentMode,
          notes: notes.trim() ? notes.trim() : null,
          waive,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(body?.message ?? "Failed to record payment.");
      }
      setTarget(null);
      setStatusMessage("Payment record updated and invoice generated.");
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Payment update failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="surface-card">
          <p className="text-xs font-semibold text-[var(--ink-secondary)]">
            Received This Quarter
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700">
            {formatInr(overview.kpis.receivedQuarterInr)}
          </p>
        </div>
        <div className="surface-card">
          <p className="text-xs font-semibold text-[var(--ink-secondary)]">
            Pending Instalments
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[var(--brand-navy)]">
            {formatInr(overview.kpis.pendingInr)}
          </p>
        </div>
        <div className="surface-card">
          <p className="text-xs font-semibold text-[var(--ink-secondary)]">
            Overdue ({overview.kpis.overdueCount})
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-rose-700">
            {formatInr(overview.kpis.overdueInr)}
          </p>
        </div>
        <div className="surface-card">
          <p className="text-xs font-semibold text-[var(--ink-secondary)]">
            Active Paying Students
          </p>
          <p className="mt-1 font-display text-2xl font-bold text-[var(--brand-navy)]">
            {overview.kpis.activePayingStudents}
          </p>
        </div>
      </section>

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

      {target ? (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="surface-card space-y-4 border-2 border-[var(--brand-navy)]"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[var(--brand-navy)]">
              Record Payment · {target.studentName} (Instalment #
              {target.instalmentNo})
            </h2>
            <button
              type="button"
              onClick={() => setTarget(null)}
              className="text-xs font-semibold underline"
            >
              Cancel
            </button>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            <label className="block text-xs font-semibold">
              Amount Paid (INR)
              <input
                type="number"
                min={0}
                disabled={waive}
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
              />
            </label>
            <label className="block text-xs font-semibold">
              Payment Mode
              <select
                disabled={waive}
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
              >
                <option value="bank_transfer">Bank Transfer</option>
                <option value="upi">UPI</option>
                <option value="card">Card</option>
                <option value="cash">Cash</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="flex items-center gap-2 pt-5 text-xs font-semibold">
              <input
                type="checkbox"
                checked={waive}
                onChange={(e) => setWaive(e.target.checked)}
              />
              Waive Instalment
            </label>
            <label className="block text-xs font-semibold md:col-span-3">
              Notes
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Transaction reference or admin note…"
                className="mt-1 w-full rounded border bg-white px-3 py-2 text-sm"
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-[var(--brand-navy)] px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save Payment Record"}
          </button>
        </form>
      ) : null}

      <section className="surface-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--border-subtle)] text-xs uppercase text-[var(--ink-secondary)]">
              <th className="py-2 pr-4">Student</th>
              <th className="py-2 pr-4">Programme</th>
              <th className="py-2 pr-4">Instalment</th>
              <th className="py-2 pr-4">Due / Paid</th>
              <th className="py-2 pr-4">Due Date</th>
              <th className="py-2 pr-4">Status</th>
              <th className="py-2 pr-4">Invoice</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {overview.records.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="py-6 text-center text-xs text-[var(--ink-secondary)]"
                >
                  No payment records yet.
                </td>
              </tr>
            ) : (
              overview.records.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-[var(--border-subtle)]/60"
                >
                  <td className="py-3 pr-4 font-semibold text-[var(--brand-navy)]">
                    {r.studentName} ({r.studentCode})
                  </td>
                  <td className="py-3 pr-4 text-xs">{r.programmeName}</td>
                  <td className="py-3 pr-4 text-xs">
                    #{r.instalmentNo} ({r.paymentPlan})
                  </td>
                  <td className="py-3 pr-4 text-xs">
                    {formatInr(r.amountDue)} / {formatInr(r.amountPaid)}
                  </td>
                  <td className="py-3 pr-4 text-xs">{r.dueDate}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                        r.status === "paid"
                          ? "bg-emerald-100 text-emerald-900"
                          : r.status === "overdue"
                            ? "bg-rose-100 text-rose-900"
                            : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-xs font-mono">
                    {r.invoiceNo ?? "—"}
                  </td>
                  <td className="py-3">
                    <button
                      type="button"
                      onClick={() => openRecord(r)}
                      className="rounded border border-[var(--border-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-navy)]"
                    >
                      Record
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
