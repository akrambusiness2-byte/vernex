import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/session';
import { apiError } from '@/lib/api';
import { createStandaloneClientSchema } from '@/lib/validations';

// Creates a single client directly in a stage column, unassigned to any
// batch. This is the "+ Add Client" action on a stage column (currently
// surfaced on the two intake stages) — the client sits on the board on its
// own until the admin explicitly groups it into a batch via
// POST /api/admin/batches.
export async function POST(req: NextRequest) {
  try {
    await requireUser();

    const body = createStandaloneClientSchema.parse(await req.json());

    const client = await prisma.client.create({
      data: {
        name: body.name,
        publication: body.publication || null,
        stage: body.stage,
      },
    });

    return NextResponse.json({ client }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
