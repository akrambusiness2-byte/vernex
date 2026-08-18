'use client';

import { useState } from 'react';
import type { SerializedClient } from '@/types/models';

const MAX_CLIENTS = 5;

/**
 * Batches are never auto-created, and this modal never invents clients
 * either — it only lets the admin group clients that already exist and are
 * currently unassigned (added earlier via a stage column's "+ Add Client").
 * There is no "type a new client here" path in this modal; that's a
 * separate, earlier action.
 */
export function CreateBatchModal({
  unassignedClients,
  onCancel,
  onCreate,
}: {
  unassignedClients: SerializedClient[];
  onCancel: () => void;
  onCreate: (clientIds: string[]) => Promise<void>;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  function toggle(id: string) {
    setSelected((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_CLIENTS) return prev;
      return [...prev, id];
    });
  }

  async function submit() {
    setSubmitting(true);
    await onCreate(selected);
    setSubmitting(false);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onCancel}
    >
      <div
        className="card w-full max-w-md p-5"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Create batch"
      >
        <h2 className="mb-1 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          Create Batch
        </h2>
        <p className="mb-4 text-[12px]" style={{ color: 'var(--text-secondary)' }}>
          Select up to {MAX_CLIENTS} unassigned clients to group into this batch.
        </p>

        {unassignedClients.length === 0 ? (
          <p className="rounded border border-dashed p-4 text-center text-[12px]" style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}>
            No unassigned clients yet. Use "+ Add Client" on a stage column first.
          </p>
        ) : (
          <div className="max-h-[50vh] space-y-1 overflow-y-auto pr-1">
            {unassignedClients.map((client) => {
              const checked = selected.includes(client.id);
              const disabled = !checked && selected.length >= MAX_CLIENTS;
              return (
                <label
                  key={client.id}
                  className="flex items-center gap-2 rounded px-2 py-1.5 text-[12px]"
                  style={{
                    background: checked ? 'var(--card)' : 'transparent',
                    color: disabled ? 'var(--text-secondary)' : 'var(--text-primary)',
                    opacity: disabled ? 0.5 : 1,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => toggle(client.id)}
                  />
                  <span className="truncate font-medium">{client.name}</span>
                  {client.publication && (
                    <span className="truncate" style={{ color: 'var(--text-secondary)' }}>
                      · {client.publication}
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className="btn-secondary text-[12px]">
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={submitting}
            className="btn-primary text-[12px]"
          >
            {submitting ? 'Creating…' : `Create Batch${selected.length ? ` (${selected.length})` : ''}`}
          </button>
        </div>
      </div>
    </div>
  );
}
