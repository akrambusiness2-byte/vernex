import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/session';
import { BoardView } from './BoardView';

// The CRM board: every batch, plus every unassigned (standalone) client,
// grouped into their stage columns in one shot. Client-side mutations
// (move/add/toggle/attach) happen optimistically in BoardView and hit the
// /api/admin/* routes directly — no polling needed for a
// single-admin-at-a-time internal tool.
export default async function CrmBoardPage() {
  await requireUser();

  const [batches, unassignedClients] = await Promise.all([
    prisma.batch.findMany({
      include: { clients: { orderBy: { position: 'asc' } } },
      orderBy: { position: 'asc' },
    }),
    prisma.client.findMany({
      where: { batchId: null },
      orderBy: { position: 'asc' },
    }),
  ]);

  return (
    <div>
      <div className="mb-4 animate-fade-in">
        <h1 className="font-heading text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          CRM Board
        </h1>
      </div>

      <BoardView
        initialBatches={JSON.parse(JSON.stringify(batches))}
        initialUnassignedClients={JSON.parse(JSON.stringify(unassignedClients))}
      />
    </div>
  );
}
