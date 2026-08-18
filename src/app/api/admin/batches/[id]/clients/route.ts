import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser, AuthError } from '@/lib/session';
import { apiError } from '@/lib/api';
import { addClientSchema } from '@/lib/validations';

const MAX_CLIENTS_PER_BATCH = 5;

// Adds a client into a batch. A batch holds at most 5 clients — enforced
// here server-side, not just in the UI's disabled-button state.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireUser();

    const batch = await prisma.batch.findUnique({
      where: { id: params.id },
      include: { clients: true },
    });
    if (!batch) throw new AuthError('Batch not found', 404);

    if (batch.clients.length >= MAX_CLIENTS_PER_BATCH) {
      throw new AuthError(`A batch can hold at most ${MAX_CLIENTS_PER_BATCH} clients`, 400);
    }

    const body = addClientSchema.parse(await req.json());

    const client = await prisma.client.create({
      data: {
        batchId: batch.id,
        name: body.name,
        publication: body.publication || null,
        position: batch.clients.length,
      },
    });

    return NextResponse.json({ client }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
