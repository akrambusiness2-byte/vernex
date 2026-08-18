import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser, AuthError } from '@/lib/session';
import { apiError } from '@/lib/api';
import { financeEntrySchema } from '@/lib/validations';
import { entryMonthToDate } from '@/lib/finance';

// Edits a Finance page line item.
export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireUser();

    const entry = await prisma.financeEntry.findUnique({ where: { id: params.id } });
    if (!entry) throw new AuthError('Entry not found', 404);

    const { entryMonth, ...body } = financeEntrySchema.parse(await req.json());

    // Only touch entryDate if the caller actually sent a month — otherwise
    // an edit that isn't about the month (e.g. just fixing the payment
    // amount) would silently bump the entry into "today"'s month.
    const updated = await prisma.financeEntry.update({
      where: { id: entry.id },
      data: entryMonth ? { ...body, entryDate: entryMonthToDate(entryMonth) } : body,
    });

    return NextResponse.json({ entry: updated });
  } catch (err) {
    return apiError(err);
  }
}

// Removes a Finance page line item.
export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireUser();

    const entry = await prisma.financeEntry.findUnique({ where: { id: params.id } });
    if (!entry) throw new AuthError('Entry not found', 404);

    await prisma.financeEntry.delete({ where: { id: entry.id } });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
