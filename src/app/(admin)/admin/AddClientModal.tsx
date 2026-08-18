'use client';

import { useState } from 'react';

/**
 * The board's other manual creation path (alongside CreateBatchModal):
 * adds exactly one client, unassigned, always into "Questionnaire Not
 * Received" — the fixed entry point for new intake. There is no stage
 * picker here on purpose (see the brief this implements); once created,
 * the client can be moved with its own status selector or by dragging its
 * card.
 */
export function AddClientModal({
  onCancel,
  onCreate,
}: {
  onCancel: () => void;
  onCreate: (name: string, publication: string) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [publication, setPublication] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit() {
    if (!name.trim()) return;
    setSubmitting(true);
    await onCreate(name.trim(), publication.trim());
    setSubmitting(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onCancel}
    >
      <div
        className="card w-full max-w-xs p-5"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Add client"
      >
        <h2 className="mb-1 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          Add Client
        </h2>
        <p className="mb-4 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
          Added straight into "Questionnaire Not Received."
        </p>

        <div className="space-y-3">
          <div>
            <label className="field-label">Client Name</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              className="field-input"
            />
          </div>
          <div>
            <label className="field-label">Publication</label>
            <input
              value={publication}
              onChange={(e) => setPublication(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              className="field-input"
            />
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn-secondary text-[12px]">
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={submitting || !name.trim()}
            className="btn-primary text-[12px]"
          >
            {submitting ? 'Adding…' : 'Add Client'}
          </button>
        </div>
      </div>
    </div>
  );
}
