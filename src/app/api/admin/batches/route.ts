import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser, AuthError } from '@/lib/session';
import { apiError } from '@/lib/api';
import { createBatchSchema } from '@/lib/validations';
import { Stage } from '@prisma/client';

const MAX_CLIENTS_PER_BATCH = 5;

// Creates a batch from clients that already exist and are currently
// unassigned — the admin picks them explicitly (clientIds). There is no
// path here (or anywhere else) that invents a client or forms a batch on
// its own. The batch's stage is taken from the first selected client's
// current stage (they were all sitting unassigned somewhere on the board),
// falling back to "Questionnaire Not Received" if none were selected. The
// display label ("Batch 24") comes from the Postgres sequence
// "Batch_label_seq" so labels stay sequential and unique even with
// concurrent creates.
export async function POST(req: NextRequest) {
  try {
    await requireUser();

    const body = await req.json().catch(() => ({}));
    const { clientIds } = createBatchSchema.parse(body);
    const ids = (clientIds ?? []).slice(0, MAX_CLIENTS_PER_BATCH);

    const selectedClients = ids.length
      ? await prisma.client.findMany({ where: { id: { in: ids }, batchId: null } })
      : [];

    if (selectedClients.length !== ids.length) {
      throw new AuthError('One or more selected clients are no longer available', 409);
    }

    const targetStage = selectedClients[0]?.stage ?? Stage.QUESTIONNAIRE_NOT_RECEIVED;

    const sequenceRows = await prisma.$queryRaw<{ nextval: bigint }[]>`
      SELECT nextval('"Batch_label_seq"')
    `;
    const sequenceRow = sequenceRows[0];
    if (!sequenceRow) throw new Error('Could not allocate a batch label');
    const label = `Batch ${sequenceRow.nextval}`;

    const last = await prisma.batch.findFirst({
      where: { stage: targetStage },
      orderBy: { position: 'desc' },
    });

    const batch = await prisma.$transaction(async (tx) => {
      const created = await tx.batch.create({
        data: { stage: targetStage, position: (last?.position ?? -1) + 1, label },
      });

      for (let i = 0; i < selectedClients.length; i++) {
        const selected = selectedClients[i];
        if (!selected) continue;
        await tx.client.update({
          where: { id: selected.id },
          data: { batchId: created.id, position: i },
        });
      }

      return tx.batch.findUniqueOrThrow({
        where: { id: created.id },
        include: { clients: { orderBy: { position: 'asc' } } },
      });
    });

    return NextResponse.json({ batch }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
