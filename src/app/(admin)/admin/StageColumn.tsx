'use client';

import { useDroppable } from '@dnd-kit/core';
import type { Stage } from '@prisma/client';
import type { SerializedBatch, SerializedClient } from '@/types/models';
import { STAGE_LABELS, STAGES_WITH_EXTRA_BORDER, RED_STAGE } from '@/lib/stages';
import { BatchCard } from './BatchCard';
import { ClientRow } from './ClientRow';

export function StageColumn({
  stage,
  batches,
  standaloneClients,
  onMoveBatch,
  onDeleteBatch,
  onSetFeatureType,
  onAddClient,
  onUpdateClient,
  onUnassignClient,
  onUploadFile,
  onMoveStandaloneClient,
  onDeleteStandaloneClient,
  matchingClientIds,
  matchingBatchIds,
}: {
  stage: Stage;
  batches: SerializedBatch[];
  standaloneClients: SerializedClient[];
  onMoveBatch: (batchId: string, stage: Stage) => void;
  onDeleteBatch: (batchId: string) => void;
  onSetFeatureType: (batchId: string, featureType: string) => void;
  onAddClient: (batchId: string, name: string, publication: string) => void;
  onUpdateClient: (clientId: string, patch: Partial<SerializedClient>) => void;
  onUnassignClient: (clientId: string) => void;
  onUploadFile: (clientId: string, kind: 'image' | 'document', file: File) => void;
  onMoveStandaloneClient: (clientId: string, stage: Stage) => void;
  onDeleteStandaloneClient: (clientId: string) => void;
  /** null = no active search; otherwise the set of client ids matching the search query. */
  matchingClientIds: Set<string> | null;
  /** null = no active search; otherwise the set of batch ids containing a match (force-expanded while searching). */
  matchingBatchIds: Set<string> | null;
}) {
  const isRedStage = stage === RED_STAGE;
  const hasExtraBorder = STAGES_WITH_EXTRA_BORDER.includes(stage);

  // Changes Required is always red, regardless of theme. The paired
  // questionnaire-intake columns get a dashed border to read as one intake
  // zone, set apart from the rest of the pipeline. Border width is a
  // consistent medium weight on every column so headings all sit on the
  // same baseline — only style/color varies.
  const borderStyle = hasExtraBorder ? 'dashed' : 'solid';

  // This whole column is one drop target (id === the Stage value), so
  // dropping any client or batch card here calls the same move handler a
  // manual status-change would — see BoardView's onDragEnd.
  const { setNodeRef, isOver } = useDroppable({ id: stage });

  return (
    <section
      className="flex w-72 shrink-0 flex-col rounded-lg transition-all duration-150"
      style={{
        borderWidth: 2,
        borderStyle,
        borderColor: isRedStage ? '#ef4444' : isOver ? 'var(--accent)' : 'var(--border)',
        background: isOver ? 'var(--card)' : 'var(--surface)',
        boxShadow: isOver ? '0 0 0 3px var(--accent-soft)' : 'none',
      }}
    >
      <header
        className="flex h-9 items-center justify-between gap-2 border-b px-3"
        style={{ borderColor: 'inherit' }}
      >
        <h2
          className="font-brand truncate text-[11px] font-bold uppercase tracking-wider leading-none"
          style={{ color: isRedStage ? '#ef4444' : 'var(--text-primary)' }}
        >
          {STAGE_LABELS[stage]}
        </h2>
        <span className="shrink-0 text-[11px] font-medium leading-none" style={{ color: 'var(--text-secondary)' }}>
          {batches.length + standaloneClients.length}
        </span>
      </header>

      <div
        ref={setNodeRef}
        className="flex-1 space-y-2 overflow-y-auto p-2"
        style={{ maxHeight: '72vh', minHeight: 140 }}
      >
        {standaloneClients.map((client) => (
          <ClientRow
            key={client.id}
            client={client}
            onUpdateClient={onUpdateClient}
            onUploadFile={onUploadFile}
            removeLabel="Delete client"
            onRemove={onDeleteStandaloneClient}
            onMoveStage={onMoveStandaloneClient}
            searchState={
              matchingClientIds ? (matchingClientIds.has(client.id) ? 'match' : 'dim') : null
            }
          />
        ))}

        {batches.length === 0 && standaloneClients.length === 0 && (
          <p className="px-1 py-5 text-center text-[11px]" style={{ color: 'var(--text-secondary)' }}>
            Nothing here yet.
          </p>
        )}
        {batches.map((batch) => (
          <BatchCard
            key={batch.id}
            batch={batch}
            isRedStage={isRedStage}
            onMoveBatch={onMoveBatch}
            onDeleteBatch={onDeleteBatch}
            onSetFeatureType={onSetFeatureType}
            onAddClient={onAddClient}
            onUpdateClient={onUpdateClient}
            onUnassignClient={onUnassignClient}
            onUploadFile={onUploadFile}
            matchingClientIds={matchingClientIds}
            forceExpanded={Boolean(matchingBatchIds?.has(batch.id))}
          />
        ))}
      </div>
    </section>
  );
}
