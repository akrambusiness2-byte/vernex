'use client';

import { useMemo, useState } from 'react';
import type { SerializedFinanceEntry } from '@/types/models';
import { monthLabel } from '@/lib/finance';
import { AddFinanceEntryModal, type FinanceDraft } from './AddFinanceEntryModal';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

type EditDraft = {
  clientName: string;
  publication: string;
  totalPayment: string;
  totalCost: string;
  entryMonth: string;
};

function toEntryMonth(entryDate: string): string {
  const d = new Date(entryDate);
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}

// Entries live in the parent (FinancePageClient) rather than here, so the
// dashboard above (hero, stats, bar chart) can react live to adds/edits/
// deletes without a page reload — this component just renders them and
// calls back up through `onEntriesChange`.
export function FinanceTable({
  entries,
  onEntriesChange,
}: {
  entries: SerializedFinanceEntry[];
  onEntriesChange: (next: SerializedFinanceEntry[]) => void;
}) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<EditDraft>({
    clientName: '',
    publication: '',
    totalPayment: '',
    totalCost: '',
    entryMonth: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const totals = useMemo(
    () =>
      entries.reduce(
        (acc, e) => ({
          totalPayment: acc.totalPayment + e.totalPayment,
          totalCost: acc.totalCost + e.totalCost,
          grossProfit: acc.grossProfit + (e.totalPayment - e.totalCost),
        }),
        { totalPayment: 0, totalCost: 0, grossProfit: 0 }
      ),
    [entries]
  );

  async function createEntry(draft: FinanceDraft) {
    setError(null);
    const res = await fetch('/api/admin/finance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    });
    const body = await res.json();
    if (!res.ok) {
      setError(body.error ?? 'Could not add entry.');
      return;
    }
    onEntriesChange([body.entry, ...entries]);
    setShowAddModal(false);
  }

  function startEdit(entry: SerializedFinanceEntry) {
    setEditingId(entry.id);
    setEditDraft({
      clientName: entry.clientName,
      publication: entry.publication,
      totalPayment: String(entry.totalPayment),
      totalCost: String(entry.totalCost),
      entryMonth: toEntryMonth(entry.entryDate),
    });
  }

  async function saveEdit(id: string) {
    setSaving(true);
    setError(null);
    const res = await fetch(`/api/admin/finance/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editDraft),
    });
    const body = await res.json();
    setSaving(false);
    if (!res.ok) {
      setError(body.error ?? 'Could not save changes.');
      return;
    }
    onEntriesChange(entries.map((e) => (e.id === id ? body.entry : e)));
    setEditingId(null);
  }

  async function deleteEntry(id: string) {
    if (!confirm('Delete this entry?')) return;
    const previous = entries;
    onEntriesChange(entries.filter((e) => e.id !== id));
    const res = await fetch(`/api/admin/finance/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      onEntriesChange(previous);
      setError('Could not delete entry.');
    }
  }

  const grossProfitOf = (payment: string, cost: string) => (Number(payment) || 0) - (Number(cost) || 0);

  return (
    <div className="card animate-fade-in overflow-hidden">
      <div
        className="flex items-center justify-between gap-3 border-b px-4 py-3"
        style={{ borderColor: 'var(--border)' }}
      >
        <h2 className="font-heading text-[14px] font-semibold" style={{ color: 'var(--text-primary)' }}>
          All Entries
        </h2>
        <button onClick={() => setShowAddModal(true)} className="btn-primary text-[12px]">
          + Add Client
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-[13px]">
          <thead
            className="border-b text-[11px] uppercase tracking-wide"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
          >
            <tr>
              <th className="px-4 py-2.5 font-medium">Client Name</th>
              <th className="px-4 py-2.5 font-medium">Publication</th>
              <th className="px-4 py-2.5 font-medium">Month</th>
              <th className="px-4 py-2.5 font-medium">Total Payment</th>
              <th className="px-4 py-2.5 font-medium">Total Cost</th>
              <th className="px-4 py-2.5 font-medium">Gross Profit</th>
              <th className="px-4 py-2.5" />
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {entries.map((entry) =>
              editingId === entry.id ? (
                <tr key={entry.id} style={{ background: 'var(--card)' }}>
                  <td className="px-4 py-2">
                    <input
                      value={editDraft.clientName}
                      onChange={(e) => setEditDraft((d) => ({ ...d, clientName: e.target.value }))}
                      className="field-input py-1.5"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      value={editDraft.publication}
                      onChange={(e) => setEditDraft((d) => ({ ...d, publication: e.target.value }))}
                      className="field-input py-1.5"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="month"
                      value={editDraft.entryMonth}
                      onChange={(e) => setEditDraft((d) => ({ ...d, entryMonth: e.target.value }))}
                      className="field-input py-1.5"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      step="0.01"
                      value={editDraft.totalPayment}
                      onChange={(e) => setEditDraft((d) => ({ ...d, totalPayment: e.target.value }))}
                      className="field-input py-1.5"
                    />
                  </td>
                  <td className="px-4 py-2">
                    <input
                      type="number"
                      step="0.01"
                      value={editDraft.totalCost}
                      onChange={(e) => setEditDraft((d) => ({ ...d, totalCost: e.target.value }))}
                      className="field-input py-1.5"
                    />
                  </td>
                  <td className="px-4 py-2" style={{ color: 'var(--text-secondary)' }}>
                    {money.format(grossProfitOf(editDraft.totalPayment, editDraft.totalCost))}
                  </td>
                  <td className="px-4 py-2 text-right whitespace-nowrap">
                    <button
                      onClick={() => saveEdit(entry.id)}
                      disabled={saving}
                      className="mr-3 text-[12px] font-medium hover:underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingId(null)}
                      className="text-[12px] hover:underline"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Cancel
                    </button>
                  </td>
                </tr>
              ) : (
                <tr key={entry.id} className="transition-colors hover:bg-[var(--card)]">
                  <td className="px-4 py-2.5 font-medium" style={{ color: 'var(--text-primary)' }}>
                    {entry.clientName}
                  </td>
                  <td className="px-4 py-2.5" style={{ color: 'var(--text-secondary)' }}>
                    {entry.publication}
                  </td>
                  <td className="px-4 py-2.5" style={{ color: 'var(--text-secondary)' }}>
                    {monthLabel(entry.entryDate, true)}
                  </td>
                  <td className="px-4 py-2.5" style={{ color: 'var(--text-primary)' }}>
                    {money.format(entry.totalPayment)}
                  </td>
                  <td className="px-4 py-2.5" style={{ color: 'var(--text-primary)' }}>
                    {money.format(entry.totalCost)}
                  </td>
                  <td
                    className="px-4 py-2.5 font-medium"
                    style={{ color: entry.totalPayment - entry.totalCost >= 0 ? '#4ade80' : '#f87171' }}
                  >
                    {money.format(entry.totalPayment - entry.totalCost)}
                  </td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    <button
                      onClick={() => startEdit(entry)}
                      className="mr-3 text-[12px] font-medium hover:underline"
                      style={{ color: 'var(--accent)' }}
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => deleteEntry(entry.id)}
                      className="text-[12px] hover:text-red-400 hover:underline"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              )
            )}

            {entries.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[13px]" style={{ color: 'var(--text-secondary)' }}>
                  No clients yet — click &quot;+ Add Client&quot; to add the first one.
                </td>
              </tr>
            )}
          </tbody>
          <tfoot>
            <tr className="border-t-2 font-semibold" style={{ borderColor: 'var(--border)', background: 'var(--card)' }}>
              <td className="px-4 py-2.5" style={{ color: 'var(--text-primary)' }} colSpan={3}>
                Total
              </td>
              <td className="px-4 py-2.5" style={{ color: 'var(--text-primary)' }}>
                {money.format(totals.totalPayment)}
              </td>
              <td className="px-4 py-2.5" style={{ color: 'var(--text-primary)' }}>
                {money.format(totals.totalCost)}
              </td>
              <td className="px-4 py-2.5" style={{ color: totals.grossProfit >= 0 ? '#4ade80' : '#f87171' }}>
                {money.format(totals.grossProfit)}
              </td>
              <td className="px-4 py-2.5" />
            </tr>
          </tfoot>
        </table>
      </div>

      {error && <p className="field-error px-4 pb-3">{error}</p>}

      {showAddModal && (
        <AddFinanceEntryModal onCancel={() => setShowAddModal(false)} onSubmit={createEntry} />
      )}
    </div>
  );
}
