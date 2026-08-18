import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/session';
import { apiError } from '@/lib/api';
import { financeEntrySchema } from '@/lib/validations';
import { entryMonthToDate } from '@/lib/finance';

// Creates a new Finance page line item.
export async function POST(req: NextRequest) {
  try {
    await requireUser();

    const { entryMonth, ...body } = financeEntrySchema.parse(await req.json());

    const entry = await prisma.financeEntry.create({
      data: { ...body, entryDate: entryMonthToDate(entryMonth) },
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
