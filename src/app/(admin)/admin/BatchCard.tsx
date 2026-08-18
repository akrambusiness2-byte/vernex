'use client';

import { useState } from 'react';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import type { Stage } from '@prisma/client';
import type { SerializedBatch, SerializedClient } from '@/types/models';
import { STAGE_LABELS, STAGE_ORDER } from '@/lib/stages';
import { ClientRow } from './ClientRow';

const MAX_CLIENTS = 5;
const FEATURE_TYPE_PRESET = 'MSN Features';
const COLLAPSE_KEY_PREFIX = 'vernex-batch-collapsed:';

export function BatchCard({
  batch,
  isRedStage,
  onMoveBatch,
  onDeleteBatch,
  onSetFeatureType,
  onAddClient,
  onUpdateClient,
  onUnassignClient,
  onUploadFile,
  matchingClientIds = null,
  forceExpanded = false,
}: {
  batch: SerializedBatch;
  isRedStage: boolean;
  onMoveBatch: (batchId: string, stage: Stage) => void;
  onDeleteBatch: (batchId: string) => void;
  onSetFeatureType: (batchId: string, featureType: string) => void;
  onAddClient: (batchId: string, name: string, publication: string) => void;
  onUpdateClient: (clientId: string, patch: Partial<SerializedClient>) => void;
  onUnassignClient: (clientId: string) => void;
  onUploadFile: (clientId: string, kind: 'image' | 'document', file: File) => void;
  /** null = no active board search; otherwise the set of matching client ids, used to highlight/dim this batch's own clients when expanded. */
  matchingClientIds?: Set<string> | null;
  /** True while a board search has a match inside this batch — overrides the admin's own collapsed preference without overwriting it. */
  forceExpanded?: boolean;
}) {
  // Collapsed by default (a compact folder), toggled per-batch, remembered
  // for the rest of the session via sessionStorage — no DB persistence
  // needed since this is purely a view preference. A search match inside
  // this batch temporarily forces it open regardless of that preference.
  const [collapsedPreference, setCollapsedPreference] = useState(() => {
    if (typeof window === 'undefined') return true;
    const saved = window.sessionStorage.getItem(COLLAPSE_KEY_PREFIX + batch.id);
    return saved === null ? true : saved === '1';
  });
  const collapsed = forceExpanded ? false : collapsedPreference;
  const [addingClient, setAddingClient] = useState(false);
  const [name, setName] = useState('');
  const [publication, setPublication] = useState('');
  const [editingFeature, setEditingFeature] = useState(false);
  const [customFeature, setCustomFeature] = useState(
    batch.featureType === FEATURE_TYPE_PRESET ? '' : batch.featureType
  );
  const atCap = batch.clients.length >= MAX_CLIENTS;
  const isOtherFeature = batch.featureType !== FEATURE_TYPE_PRESET;

  // The whole batch is a single drag item (matches the "batch moves as one
  // unit" rule) — dragging it and picking a stage from the dropdown below
  // both call onMoveBatch, so they can never disagree about the result. The
  // drag listeners live on the full header row (not just the label text) so
  // there's a generous, easy-to-grab hit target.
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `batch:${batch.id}`,
  });

  function toggleCollapsed() {
    setCollapsedPreference((prev) => {
      const next = !prev;
      window.sessionStorage.setItem(COLLAPSE_KEY_PREFIX + batch.id, next ? '1' : '0');
      return next;
    });
  }

  function submitAddClient() {
    if (!name.trim() || atCap) return;
    onAddClient(batch.id, name.trim(), publication.trim());
    setName('');
    setPublication('');
    setAddingClient(false);
  }

  function handleFeatureSelect(value: string) {
    if (value === 'MSN') {
      onSetFeatureType(batch.id, FEATURE_TYPE_PRESET);
      setEditingFeature(false);
    } else {
      setEditingFeature(true);
    }
  }

  function submitCustomFeature() {
    const trimmed = customFeature.trim();
    if (!trimmed) return;
    onSetFeatureType(batch.id, trimmed);
    setEditingFeature(false);
  }

  const border = isRedStage ? 'rgba(239,68,68,0.4)' : 'var(--border)';

  return (
    <div
      ref={setNodeRef}
      className="card-lift rounded-md p-2"
      style={{
        borderWidth: 2,
        borderStyle: 'solid',
        borderColor: border,
        background: 'var(--card)',
        transform: transform ? CSS.Translate.toString(transform) : undefined,
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 10 : undefined,
        position: isDragging ? 'relative' : undefined,
        boxShadow: isDragging ? '0 12px 28px -10px var(--shadow-color)' : undefined,
      }}
    >
      <div
        {...attributes}
        {...listeners}
        onClick={toggleCollapsed}
        className="flex cursor-grab items-center justify-between gap-1.5 touch-none select-none active:cursor-grabbing"
        title="Drag to move this batch — click to expand/collapse"
      >
        <span
          className="flex min-w-0 items-center gap-1.5 truncate text-[12px] font-semibold"
          style={{ color: isRedStage ? '#ef4444' : 'var(--text-primary)' }}
        >
          <span aria-hidden style={{ color: 'var(--text-secondary)' }}>
            {collapsed ? '▸' : '▾'}
          </span>
          📁 {batch.label}
          {collapsed && (
            <span className="badge shrink-0" style={{ background: 'var(--surface)', color: 'var(--text-secondary)' }}>
              {batch.clients.length}
            </span>
          )}
        </span>
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            if (confirm('Delete this batch? Its clients will be unassigned, not deleted.')) {
              onDeleteBatch(batch.id);
            }
          }}
          className="shrink-0 text-[11px] leading-none transition-colors hover:text-red-400"
          style={{ color: 'var(--text-secondary)' }}
          title="Delete batch"
        >
          ✕
        </button>
      </div>

      {!collapsed && (
        <div className="animate-fade-in">
          {/* Feature type control: top-right of the card, MSN preset or free-form Other */}
          <div className="mb-1.5 mt-2 flex items-center gap-1">
            <select
              aria-label="Feature type"
              value={isOtherFeature ? 'OTHER' : 'MSN'}
              onChange={(e) => handleFeatureSelect(e.target.value)}
              className="min-w-0 flex-1 rounded border px-1.5 py-1 text-[11px]"
              style={{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text-primary)' }}
            >
              <option value="MSN">MSN Features</option>
              <option value="OTHER">Other Features…</option>
            </select>
            <select
              aria-label="Move batch to stage"
              value={batch.stage}
              onChange={(e) => onMoveBatch(batch.id, e.target.value as Stage)}
              className="min-w-0 flex-1 rounded border px-1.5 py-1 text-[11px]"
              style={{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text-primary)' }}
            >
              {STAGE_ORDER.map((s) => (
                <option key={s} value={s}>
                  {STAGE_LABELS[s]}
                </option>
              ))}
            </select>
          </div>

          {isOtherFeature && !editingFeature && (
            <button
              type="button"
              onClick={() => setEditingFeature(true)}
              className="mb-1.5 block truncate text-[11px] font-medium hover:underline"
              style={{ color: 'var(--accent)' }}
              title="Edit feature type"
            >
              {batch.featureType}
            </button>
          )}

          {editingFeature && (
            <div className="mb-1.5 flex gap-1">
              <input
                autoFocus
                value={customFeature}
                onChange={(e) => setCustomFeature(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitCustomFeature()}
                placeholder="e.g. Forbes Feature"
                className="min-w-0 flex-1 rounded border px-1.5 py-1 text-[11px]"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text-primary)' }}
              />
              <button
                type="button"
                onClick={submitCustomFeature}
                className="rounded px-2 text-[11px] font-medium"
                style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
              >
                Save
              </button>
            </div>
          )}

          <div className="space-y-1">
            {batch.clients.map((client) => (
              <ClientRow
                key={client.id}
                client={client}
                onUpdateClient={onUpdateClient}
                onUploadFile={onUploadFile}
                removeLabel="Remove from batch"
                onRemove={onUnassignClient}
                searchState={
                  matchingClientIds ? (matchingClientIds.has(client.id) ? 'match' : 'dim') : null
                }
              />
            ))}
            {batch.clients.length === 0 && (
              <p className="py-2 text-center text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                No clients in this batch yet.
              </p>
            )}
          </div>

          {addingClient ? (
            <div className="mt-1.5 space-y-1 rounded border p-1.5" style={{ borderColor: border }}>
              <input
                autoFocus
                placeholder="Client name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitAddClient()}
                className="w-full rounded border px-1.5 py-1 text-[11px]"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text-primary)' }}
              />
              <input
                placeholder="Publication"
                value={publication}
                onChange={(e) => setPublication(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitAddClient()}
                className="w-full rounded border px-1.5 py-1 text-[11px]"
                style={{ borderColor: 'var(--border)', background: 'var(--surface)', color: 'var(--text-primary)' }}
              />
              <div className="flex gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={submitAddClient}
                  className="rounded px-2 py-0.5 text-[11px] font-medium"
                  style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
                >
                  Add
                </button>
                <button
                  type="button"
                  onClick={() => setAddingClient(false)}
                  className="px-2 py-0.5 text-[11px]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            !atCap && (
              <button
                type="button"
                onClick={() => setAddingClient(true)}
                className="mt-1.5 w-full rounded border border-dashed py-1 text-[11px] font-medium transition-colors hover:bg-[var(--surface)]"
                style={{ borderColor: border, color: 'var(--accent)' }}
              >
                + Add Client
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}
