'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import type { Stage } from '@prisma/client';
import type { SerializedBatch, SerializedClient } from '@/types/models';
import { STAGE_ORDER } from '@/lib/stages';
import { StageColumn } from './StageColumn';
import { ThemeSelector } from './ThemeSelector';
import { CreateBatchModal } from './CreateBatchModal';
import { AddClientModal } from './AddClientModal';

/**
 * Owns all board state (batches AND unassigned/standalone clients) and
 * every mutation. Mutations are applied to local state immediately
 * (optimistic) so any action feels instant, then fired at the API in the
 * background. On failure we roll back by re-syncing to the server via
 * router.refresh() (see the effect below).
 *
 * Nothing here ever creates a batch or a client on its own — every
 * mutation is a direct result of an explicit admin action: the "Add
 * Client" / "Create Batch" buttons, a status dropdown, or a drag-and-drop
 * move. Drag-and-drop (via @dnd-kit/core, wired up in this component) and
 * the status dropdowns are two different triggers for the exact same
 * handlers (handleMoveBatch / handleMoveStandaloneClient), so they can
 * never disagree about the result.
 */
export function BoardView({
  initialBatches,
  initialUnassignedClients,
}: {
  initialBatches: SerializedBatch[];
  initialUnassignedClients: SerializedClient[];
}) {
  const router = useRouter();
  const [batches, setBatches] = useState<SerializedBatch[]>(initialBatches);
  const [unassignedClients, setUnassignedClients] = useState<SerializedClient[]>(
    initialUnassignedClients
  );
  const [error, setError] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAddClientModal, setShowAddClientModal] = useState(false);
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  // Debounced so filtering doesn't recompute on every keystroke while
  // typing fast — the input itself stays instantly responsive either way,
  // only the highlight/dim pass across the board waits for the pause.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 200);
    return () => clearTimeout(t);
  }, [searchInput]);

  // Small activation distance so a plain click (to expand a card, or hit a
  // button/select inside one) doesn't get mistaken for a drag start.
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  useEffect(() => {
    setBatches(initialBatches);
  }, [initialBatches]);
  useEffect(() => {
    setUnassignedClients(initialUnassignedClients);
  }, [initialUnassignedClients]);

  function resync() {
    router.refresh();
  }

  async function reportFailure(message: string) {
    setError(message);
    resync();
  }

  const byStage = useMemo(() => {
    const map = new Map<Stage, SerializedBatch[]>();
    for (const stage of STAGE_ORDER) map.set(stage, []);
    for (const batch of batches) {
      map.get(batch.stage)?.push(batch);
    }
    for (const list of map.values()) list.sort((a, b) => a.position - b.position);
    return map;
  }, [batches]);

  const standaloneByStage = useMemo(() => {
    const map = new Map<Stage, SerializedClient[]>();
    for (const stage of STAGE_ORDER) map.set(stage, []);
    for (const client of unassignedClients) {
      map.get(client.stage)?.push(client);
    }
    for (const list of map.values()) list.sort((a, b) => a.position - b.position);
    return map;
  }, [unassignedClients]);

  // Client-name search, live across both standalone cards and clients
  // inside batches. `null` (no active query) is distinct from an empty
  // Set (query active, nothing matched) — StageColumn/BatchCard/ClientRow
  // only dim non-matches when this is non-null, so the board looks normal
  // whenever the search box is empty.
  const matchingClientIds = useMemo(() => {
    if (!debouncedSearch) return null;
    const query = debouncedSearch.toLowerCase();
    const ids = new Set<string>();
    for (const c of unassignedClients) if (c.name.toLowerCase().includes(query)) ids.add(c.id);
    for (const b of batches) for (const c of b.clients) if (c.name.toLowerCase().includes(query)) ids.add(c.id);
    return ids;
  }, [debouncedSearch, unassignedClients, batches]);

  // Batches containing at least one match auto-expand while searching (so
  // a match inside a collapsed batch is actually visible), regardless of
  // the admin's own collapsed/expanded preference for that batch.
  const matchingBatchIds = useMemo(() => {
    if (!matchingClientIds) return null;
    const ids = new Set<string>();
    for (const b of batches) if (b.clients.some((c) => matchingClientIds.has(c.id))) ids.add(b.id);
    return ids;
  }, [matchingClientIds, batches]);

  const activeDragLabel = useMemo(() => {
    if (!activeDragId) return null;
    const [kind, id] = activeDragId.split(':');
    if (kind === 'batch') return batches.find((b) => b.id === id)?.label ?? null;
    if (kind === 'client') {
      return (
        unassignedClients.find((c) => c.id === id)?.name ??
        batches.flatMap((b) => b.clients).find((c) => c.id === id)?.name ??
        null
      );
    }
    return null;
  }, [activeDragId, batches, unassignedClients]);

  // --- Standalone clients (no batch) ---

  async function handleAddStandaloneClient(name: string, publication: string) {
    setError(null);
    try {
      const res = await fetch('/api/admin/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage: 'QUESTIONNAIRE_NOT_RECEIVED', name, publication }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'Could not add client.');
      setUnassignedClients((prev) => [...prev, body.client]);
      setShowAddClientModal(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add client.');
    }
  }

  async function handleMoveStandaloneClient(clientId: string, stage: Stage) {
    const previous = unassignedClients;
    setUnassignedClients((prev) => prev.map((c) => (c.id === clientId ? { ...c, stage } : c)));
    try {
      const res = await fetch(`/api/admin/clients/${clientId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Could not move client.');
      }
    } catch (e) {
      setUnassignedClients(previous);
      reportFailure(e instanceof Error ? e.message : 'Could not move client.');
    }
  }

  async function handleDeleteStandaloneClient(clientId: string) {
    const previous = unassignedClients;
    setUnassignedClients((prev) => prev.filter((c) => c.id !== clientId));
    try {
      const res = await fetch(`/api/admin/clients/${clientId}`, { method: 'DELETE' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Could not delete client.');
      }
    } catch (e) {
      setUnassignedClients(previous);
      reportFailure(e instanceof Error ? e.message : 'Could not delete client.');
    }
  }

  // --- Batches ---

  async function handleCreateBatch(clientIds: string[]) {
    setError(null);
    try {
      const res = await fetch('/api/admin/batches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ clientIds }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'Could not create batch.');
      setBatches((prev) => [...prev, body.batch]);
      setUnassignedClients((prev) => prev.filter((c) => !clientIds.includes(c.id)));
      setShowCreateModal(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create batch.');
      resync();
    }
  }

  async function handleMoveBatch(batchId: string, stage: Stage) {
    const previous = batches;
    setBatches((prev) => prev.map((b) => (b.id === batchId ? { ...b, stage } : b)));
    try {
      const res = await fetch(`/api/admin/batches/${batchId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Could not move batch.');
      }
    } catch (e) {
      setBatches(previous);
      reportFailure(e instanceof Error ? e.message : 'Could not move batch.');
    }
  }

  async function handleSetFeatureType(batchId: string, featureType: string) {
    const previous = batches;
    setBatches((prev) => prev.map((b) => (b.id === batchId ? { ...b, featureType } : b)));
    try {
      const res = await fetch(`/api/admin/batches/${batchId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featureType }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Could not update feature type.');
      }
    } catch (e) {
      setBatches(previous);
      reportFailure(e instanceof Error ? e.message : 'Could not update feature type.');
    }
  }

  async function handleDeleteBatch(batchId: string) {
    // The batch's clients come back as standalone cards in its current
    // stage (the API stamps that stage onto them before unassigning) — we
    // resync rather than guess the merge locally, since it's a rare action.
    setError(null);
    try {
      const res = await fetch(`/api/admin/batches/${batchId}`, { method: 'DELETE' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Could not delete batch.');
      }
      resync();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not delete batch.');
    }
  }

  async function handleAddClientToBatch(batchId: string, name: string, publication: string) {
    try {
      const res = await fetch(`/api/admin/batches/${batchId}/clients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, publication }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? 'Could not add client.');
      setBatches((prev) =>
        prev.map((b) => (b.id === batchId ? { ...b, clients: [...b.clients, body.client] } : b))
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add client.');
    }
  }

  async function handleUnassignClient(clientId: string) {
    // The client reappears as a standalone card in its batch's current
    // stage — again, resync rather than guess locally.
    setError(null);
    try {
      const res = await fetch(`/api/admin/clients/${clientId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batchId: null }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Could not remove client from batch.');
      }
      resync();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not remove client from batch.');
    }
  }

  // --- Shared client edits (slot, link, attachments) — works for both
  // batched and standalone clients since both live in one of the two state
  // slices above. ---

  function patchClientLocal(clientId: string, patch: Partial<SerializedClient>) {
    setBatches((prev) =>
      prev.map((b) => ({
        ...b,
        clients: b.clients.map((c) => (c.id === clientId ? { ...c, ...patch } : c)),
      }))
    );
    setUnassignedClients((prev) => prev.map((c) => (c.id === clientId ? { ...c, ...patch } : c)));
  }

  async function handleUpdateClient(clientId: string, patch: Partial<SerializedClient>) {
    const previousBatches = batches;
    const previousUnassigned = unassignedClients;
    patchClientLocal(clientId, patch);
    try {
      const res = await fetch(`/api/admin/clients/${clientId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? 'Could not update client.');
      }
    } catch (e) {
      setBatches(previousBatches);
      setUnassignedClients(previousUnassigned);
      reportFailure(e instanceof Error ? e.message : 'Could not update client.');
    }
  }

  async function handleUploadFile(clientId: string, kind: 'image' | 'document', file: File) {
    const form = new FormData();
    form.append('file', file);
    try {
      const res = await fetch(`/api/admin/clients/${clientId}/${kind}`, {
        method: 'POST',
        body: form,
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `Could not upload ${kind}.`);
      patchClientLocal(clientId, body.client);
    } catch (e) {
      setError(e instanceof Error ? e.message : `Could not upload ${kind}.`);
    }
  }

  // --- Drag and drop ---
  // Dropping a card on a column fires the exact same handler a status
  // dropdown would (handleMoveBatch / handleMoveStandaloneClient) — see
  // those above. This is what keeps drag-drop and the dropdown consistent
  // by construction rather than by convention.

  function handleDragStart(event: DragStartEvent) {
    setActiveDragId(String(event.active.id));
  }

  function handleDragEnd(event: DragEndEvent) {
    setActiveDragId(null);
    const stage = event.over?.id as Stage | undefined;
    if (!stage) return;

    const [kind, id] = String(event.active.id).split(':');
    if (!id) return;

    if (kind === 'batch') {
      const batch = batches.find((b) => b.id === id);
      if (batch && batch.stage !== stage) handleMoveBatch(id, stage);
    } else if (kind === 'client') {
      const client = unassignedClients.find((c) => c.id === id);
      if (client && client.stage !== stage) handleMoveStandaloneClient(id, stage);
    }
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div>
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setShowAddClientModal(true)} className="btn-primary">
            + Add Client
          </button>
          <button type="button" onClick={() => setShowCreateModal(true)} className="btn-secondary">
            + Create Batch
          </button>

          <div className="relative ml-auto w-full max-w-[220px] sm:w-56">
            <span
              aria-hidden
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[12px]"
              style={{ color: 'var(--text-secondary)' }}
            >
              🔍
            </span>
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search clients…"
              aria-label="Search clients by name"
              className="field-input py-1.5 pl-7 text-[12px]"
            />
          </div>

          {error && (
            <p role="alert" className="w-full text-[13px] font-medium text-red-400">
              {error}
            </p>
          )}
        </div>

        <div className="board-scroll flex gap-3 overflow-x-auto pb-3">
          {STAGE_ORDER.map((stage, i) => (
            <div key={stage} className="animate-fade-in" style={{ animationDelay: `${i * 35}ms` }}>
              <StageColumn
                stage={stage}
                batches={byStage.get(stage) ?? []}
                standaloneClients={standaloneByStage.get(stage) ?? []}
                onMoveBatch={handleMoveBatch}
                onDeleteBatch={handleDeleteBatch}
                onSetFeatureType={handleSetFeatureType}
                onAddClient={handleAddClientToBatch}
                onUpdateClient={handleUpdateClient}
                onUnassignClient={handleUnassignClient}
                onUploadFile={handleUploadFile}
                onMoveStandaloneClient={handleMoveStandaloneClient}
                onDeleteStandaloneClient={handleDeleteStandaloneClient}
                matchingClientIds={matchingClientIds}
                matchingBatchIds={matchingBatchIds}
              />
            </div>
          ))}
        </div>

        {/* Theme selector sits at the very bottom of the page, below the
            board's own horizontal scroll row. */}
        <div className="mt-4 border-t pt-3" style={{ borderColor: 'var(--border)' }}>
          <ThemeSelector />
        </div>

        {showCreateModal && (
          <CreateBatchModal
            unassignedClients={unassignedClients}
            onCancel={() => setShowCreateModal(false)}
            onCreate={handleCreateBatch}
          />
        )}
        {showAddClientModal && (
          <AddClientModal
            onCancel={() => setShowAddClientModal(false)}
            onCreate={handleAddStandaloneClient}
          />
        )}
      </div>

      <DragOverlay>
        {activeDragId && activeDragLabel ? (
          <div
            className="rounded-md px-3 py-2 text-[12px] font-semibold shadow-lg"
            style={{ background: 'var(--accent)', color: 'var(--accent-contrast)' }}
          >
            {activeDragId.startsWith('batch:') ? `📁 ${activeDragLabel}` : activeDragLabel}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
