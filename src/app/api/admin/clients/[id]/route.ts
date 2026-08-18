import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser, AuthError } from '@/lib/session';
import { apiError } from '@/lib/api';
import { updateClientSchema } from '@/lib/validations';

// Partial update: name/publication edits, the link attachment, the
// mutually-exclusive slot, moving an unassigned client between stages, and
// unassigning a client from its batch (batchId: null) all go through this
// one endpoint since they're all "edit this client" actions. `slot` is a
// single enum field (see prisma/schema.prisma), so mutual exclusivity is
// enforced by the type itself — there's no separate "clear the other slot"
// step to get wrong.
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireUser();

    const client = await prisma.client.findUnique({ where: { id: params.id }, include: { batch: true } });
    if (!client) throw new AuthError('Client not found', 404);

    const body = updateClientSchema.parse(await req.json());

    // Unassigning from a batch: stamp the batch's current stage onto the
    // client first so it reappears as a standalone card in the right
    // column, then clear batchId.
    const unassigning = body.batchId === null && client.batchId !== null;

    const updated = await prisma.client.update({
      where: { id: client.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.publication !== undefined ? { publication: body.publication || null } : {}),
        ...(body.linkUrl !== undefined ? { linkUrl: body.linkUrl || null } : {}),
        ...(body.slot !== undefined ? { slot: body.slot } : {}),
        ...(body.stage !== undefined ? { stage: body.stage } : {}),
        ...(unassigning
          ? { batchId: null, stage: client.batch?.stage ?? client.stage }
          : {}),
      },
    });

    return NextResponse.json({ client: updated });
  } catch (err) {
    return apiError(err);
  }
}

// Permanently deletes a client (used for standalone/unassigned clients —
// the board's "Remove from batch" action unassigns via PATCH instead of
// calling this).
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireUser();

    const client = await prisma.client.findUnique({ where: { id: params.id } });
    if (!client) throw new AuthError('Client not found', 404);

    await prisma.client.delete({ where: { id: client.id } });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
