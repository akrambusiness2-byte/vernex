import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser, AuthError } from '@/lib/session';
import { apiError } from '@/lib/api';
import { updateBatchSchema } from '@/lib/validations';

// Single PATCH used for two independent batch edits: moving the whole
// batch to a new stage, and/or setting its feature type (MSN Features or a
// free-form "Other" value). Moving a batch also bumps it to the back of the
// destination column (matches the "whole batch moves as one object" rule).
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireUser();

    const batch = await prisma.batch.findUnique({ where: { id: params.id } });
    if (!batch) throw new AuthError('Batch not found', 404);

    const { stage, featureType } = updateBatchSchema.parse(await req.json());

    let position = batch.position;
    if (stage) {
      const last = await prisma.batch.findFirst({
        where: { stage },
        orderBy: { position: 'desc' },
      });
      position = (last?.position ?? -1) + 1;
    }

    const updated = await prisma.batch.update({
      where: { id: batch.id },
      data: {
        ...(stage ? { stage, position } : {}),
        ...(featureType !== undefined ? { featureType } : {}),
      },
      include: { clients: { orderBy: { position: 'asc' } } },
    });

    return NextResponse.json({ batch: updated });
  } catch (err) {
    return apiError(err);
  }
}

// Deletes a batch. Its clients are NOT deleted — they're unassigned (the
// FK is ON DELETE SET NULL) and land back in the stage the batch was last
// in, which we stamp onto them explicitly first so they reappear in the
// right column as standalone cards.
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireUser();

    const batch = await prisma.batch.findUnique({ where: { id: params.id } });
    if (!batch) throw new AuthError('Batch not found', 404);

    await prisma.$transaction([
      prisma.client.updateMany({ where: { batchId: batch.id }, data: { stage: batch.stage } }),
      prisma.batch.delete({ where: { id: batch.id } }),
    ]);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
