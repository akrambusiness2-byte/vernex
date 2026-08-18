'use client';

import { useRef, useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import type { Stage } from '@prisma/client';
import type { SerializedClient } from '@/types/models';
import { STAGE_LABELS, STAGE_ORDER } from '@/lib/stages';

/**
 * A single client entry (inside a batch card, or standalone in a stage
 * column). Draft/link/image status is always visible via badges + inline
 * view links on the collapsed row — no click-through required just to
 * check what's attached. Clicking the row still "opens" it to reveal the
 * #1/#2 slot toggles and the attach controls (only settable once you've
 * clicked into that specific client).
 *
 * `removeLabel`/`onRemove` are caller-supplied so the same component can
 * mean "unassign from this batch" (BatchCard) or "delete this client"
 * (a standalone card) without ClientRow needing to know which context it's
 * in.
 *
 * `onMoveStage` (standalone clients only — batched clients move as part of
 * their batch) renders an always-visible status dropdown AND makes the row
 * draggable between stage columns; dropping it and picking a status from
 * the dropdown both call the exact same handler, so the two ways of moving
 * a card can never disagree about the result.
 */
export function ClientRow({
  client,
  onUpdateClient,
  onUploadFile,
  removeLabel,
  onRemove,
  onMoveStage,
  searchState = null,
}: {
  client: SerializedClient;
  onUpdateClient: (clientId: string, patch: Partial<SerializedClient>) => void;
  onUploadFile: (clientId: string, kind: 'image' | 'document', file: File) => void;
  removeLabel?: string;
  onRemove?: (clientId: string) => void;
  onMoveStage?: (clientId: string, stage: Stage) => void;
  /** Board-search result for this card: 'match' highlights it, 'dim' fades it, null/omitted means no active search. */
  searchState?: 'match' | 'dim' | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const [linkDraft, setLinkDraft] = useState(client.linkUrl ?? '');
  const imageInputRef = useRef<HTMLInputElement>(null);
  const documentInputRef = useRef<HTMLInputElement>(null);
  const hasDraft = Boolean(client.documentKey);

  const draggable = Boolean(onMoveStage);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `client:${client.id}`,
    disabled: !draggable,
  });

  function saveLink() {
    if (linkDraft.trim() !== (client.linkUrl ?? '')) {
      onUpdateClient(client.id, { linkUrl: linkDraft.trim() });
    }
  }

  // Slot is a single field (see prisma/schema.prisma's Slot enum), so
  // setting one always implicitly clears the other — there's no way for
  // both to be true at once. Clicking an already-active slot toggles it off.
  function toggleSlot(target: 'SLOT1' | 'SLOT2') {
    onUpdateClient(client.id, { slot: client.slot === target ? 'NONE' : target });
  }

  const slotRing =
    client.slot === 'SLOT1' ? '0 0 0 2px #f59e0b' : client.slot === 'SLOT2' ? '0 0 0 2px #38bdf8' : null;
  const searchRing = searchState === 'match' ? '0 0 0 2px var(--accent), 0 0 16px var(--accent-soft)' : null;
  const boxShadow = [slotRing, searchRing].filter(Boolean).join(', ') || undefined;

  return (
    <div
      ref={setNodeRef}
      {...(draggable ? attributes : {})}
      {...(draggable ? listeners : {})}
      className="card-lift rounded p-1.5 transition-opacity duration-200"
      style={{
        background: 'var(--surface)',
        boxShadow,
        transform: transform ? CSS.Translate.toString(transform) : undefined,
        opacity: isDragging ? 0.5 : searchState === 'dim' ? 0.35 : 1,
        zIndex: isDragging ? 10 : undefined,
        position: isDragging ? 'relative' : undefined,
        cursor: draggable ? 'grab' : 'pointer',
        touchAction: draggable ? 'none' : undefined,
      }}
      onClick={() => setExpanded((v) => !v)}
    >
      <div className="flex items-center gap-1.5">
        {draggable && (
          <span
            aria-hidden
            className="shrink-0 select-none"
            style={{ color: 'var(--text-secondary)' }}
          >
            ⠿
          </span>
        )}
        {client.slot === 'SLOT1' && <span title="#1 Slot">⭐</span>}
        <span
          className="truncate text-[12px]"
          style={{
            color: 'var(--text-primary)',
            fontWeight: client.slot === 'SLOT1' ? 700 : client.slot === 'SLOT2' ? 600 : 400,
          }}
        >
          {client.name}
        </span>
        <span
          className="badge ml-auto shrink-0"
          style={
            hasDraft
              ? { background: 'rgba(34,197,94,0.15)', color: '#4ade80' }
              : { background: 'var(--card)', color: 'var(--text-secondary)' }
          }
        >
          {hasDraft ? 'Draft ✓' : 'No draft'}
        </span>
      </div>

      {client.publication && (
        <p className="truncate text-[11px]" style={{ color: 'var(--text-secondary)' }}>
          {client.publication}
        </p>
      )}

      {/* Always-visible status selector for standalone clients: changing it
          moves the card to that stage column immediately, the same as
          dragging it there. */}
      {onMoveStage && (
        <select
          aria-label="Status"
          value={client.stage}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
          onChange={(e) => onMoveStage(client.id, e.target.value as Stage)}
          className="mt-1 w-full rounded border px-1.5 py-1 text-[11px]"
          style={{ borderColor: 'var(--border)', background: 'var(--card)', color: 'var(--text-primary)' }}
        >
          {STAGE_ORDER.map((s) => (
            <option key={s} value={s}>
              {STAGE_LABELS[s]}
            </option>
          ))}
        </select>
      )}

      {/* Glanceable attachment row: every attachment's presence + an inline
          view link, all visible without opening the client card. */}
      {(client.linkUrl || client.imageKey || hasDraft) && (
        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
          {hasDraft && (
            <a
              href={`/api/admin/files/${client.id}/document`}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="font-medium hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              📄 Draft
            </a>
          )}
          {client.imageKey && (
            <a
              href={`/api/admin/files/${client.id}/image`}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="font-medium hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              🖼️ Image
            </a>
          )}
          {client.linkUrl && (
            <a
              href={client.linkUrl}
              target="_blank"
              rel="noreferrer"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="font-medium hover:underline"
              style={{ color: 'var(--accent)' }}
            >
              🔗 Questionnaire
            </a>
          )}
        </div>
      )}

      {expanded && (
        <div
          className="animate-fade-in mt-1.5 space-y-1.5 border-t pt-1.5"
          style={{ borderColor: 'var(--border)' }}
          onClick={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => toggleSlot('SLOT1')}
              className="flex-1 rounded border px-2 py-1 text-[11px] font-medium"
              style={
                client.slot === 'SLOT1'
                  ? { background: '#f59e0b', color: '#111', borderColor: '#f59e0b' }
                  : { borderColor: 'var(--border)', color: 'var(--text-secondary)' }
              }
            >
              ⭐ #1 Slot {client.slot === 'SLOT1' ? '(on)' : ''}
            </button>
            <button
              type="button"
              onClick={() => toggleSlot('SLOT2')}
              className="flex-1 rounded border px-2 py-1 text-[11px] font-medium"
              style={
                client.slot === 'SLOT2'
                  ? { background: '#38bdf8', color: '#111', borderColor: '#38bdf8' }
                  : { borderColor: 'var(--border)', color: 'var(--text-secondary)' }
              }
            >
              #2 Slot {client.slot === 'SLOT2' ? '(on)' : ''}
            </button>
          </div>

          <div>
            <label
              htmlFor={`questionnaire-link-${client.id}`}
              className="mb-0.5 block text-[10px] font-medium uppercase tracking-wide"
              style={{ color: 'var(--text-secondary)' }}
            >
              Questionnaire Link
            </label>
            <input
              id={`questionnaire-link-${client.id}`}
              name="questionnaireLink"
              value={linkDraft}
              onChange={(e) => setLinkDraft(e.target.value)}
              onBlur={saveLink}
              onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
              placeholder="Paste the questionnaire link…"
              className="w-full rounded border px-2 py-1 text-[11px]"
              style={{ borderColor: 'var(--border)', background: 'var(--card)', color: 'var(--text-primary)' }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="rounded border px-2 py-1"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              🖼️ {client.imageKey ? 'Replace image' : 'Attach image'}
            </button>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadFile(client.id, 'image', file);
                e.target.value = '';
              }}
            />

            <button
              type="button"
              onClick={() => documentInputRef.current?.click()}
              className="rounded border px-2 py-1"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              📄 {hasDraft ? 'Replace draft' : 'Attach draft'}
            </button>
            <input
              ref={documentInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.txt,.md,.rtf"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadFile(client.id, 'document', file);
                e.target.value = '';
              }}
            />
          </div>

          {onRemove && (
            <button
              type="button"
              onClick={() => {
                if (confirm(`${removeLabel ?? 'Remove'} ${client.name}?`)) onRemove(client.id);
              }}
              className="text-[11px] font-medium text-red-400 hover:underline"
            >
              {removeLabel ?? 'Remove'}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
