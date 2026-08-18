'use client';

import { useState } from 'react';

export type FinanceDraft = {
  clientName: string;
  publication: string;
  totalPayment: string;
  totalCost: string;
  entryMonth: string;
};

function currentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

const EMPTY: FinanceDraft = {
  clientName: '',
  publication: '',
  totalPayment: '',
  totalCost: '',
  entryMonth: currentMonth(),
};

/**
 * A compact, square/grid entry form (2 columns, stacked fields) rather than
 * a wide horizontal row — deliberately laid out like a login form, not
 * stretched across the page.
 */
export function AddFinanceEntryModal({
  onCancel,
  onSubmit,
}: {
  onCancel: () => void;
  onSubmit: (draft: FinanceDraft) => Promise<void>;
}) {
  const [draft, setDraft] = useState<FinanceDraft>(() => ({ ...EMPTY, entryMonth: currentMonth() }));
  const [submitting, setSubmitting] = useState(false);

  const grossProfit = (Number(draft.totalPayment) || 0) - (Number(draft.totalCost) || 0);
  const canSubmit = draft.clientName.trim() && draft.publication.trim();

  async function submit() {
    if (!canSubmit) return;
    setSubmitting(true);
    await onSubmit(draft);
    setSubmitting(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onCancel}>
      <div
        className="card w-full max-w-xs p-5"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Add finance entry"
      >
        <h2 className="mb-4 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          Add Client
        </h2>

        <div className="grid grid-cols-2 gap-x-2 gap-y-3">
          <div className="col-span-2">
            <label className="field-label">Client Name</label>
            <input
              autoFocus
              value={draft.clientName}
              onChange={(e) => setDraft((d) => ({ ...d, clientName: e.target.value }))}
              className="field-input"
            />
          </div>
          <div className="col-span-2">
            <label className="field-label">Publication</label>
            <input
              value={draft.publication}
              onChange={(e) => setDraft((d) => ({ ...d, publication: e.target.value }))}
              className="field-input"
            />
          </div>
          <div className="col-span-2">
            <label className="field-label">Month</label>
            <input
              type="month"
              value={draft.entryMonth}
              onChange={(e) => setDraft((d) => ({ ...d, entryMonth: e.target.value }))}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Total Payment</label>
            <input
              type="number"
              step="0.01"
              placeholder="0.00"
              value={draft.totalPayment}
              onChange={(e) => setDraft((d) => ({ ...d, totalPayment: e.target.value }))}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Total Cost</label>
            <input
              type="number"
              step="0.01"
              placeholder="0.00"
              value={draft.totalCost}
              onChange={(e) => setDraft((d) => ({ ...d, totalCost: e.target.value }))}
              className="field-input"
            />
          </div>
        </div>

        <p className="mt-3 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
          Gross profit:{' '}
          <span style={{ color: grossProfit >= 0 ? '#4ade80' : '#f87171', fontWeight: 600 }}>
            {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(grossProfit)}
          </span>
        </p>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn-secondary text-[12px]">
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={submitting || !canSubmit}
            className="btn-primary text-[12px]"
          >
            {submitting ? 'Adding…' : 'Add Client'}
          </button>
        </div>
      </div>
    </div>
  );
}
