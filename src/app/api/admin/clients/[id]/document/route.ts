import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireUser, AuthError } from '@/lib/session';
import { apiError } from '@/lib/api';
import { saveFile, deleteFile } from '@/lib/storage';

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10MB

// Attaches (or replaces) a client's document. Only one document per client —
// a re-upload deletes the previous blob.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireUser();

    const client = await prisma.client.findUnique({ where: { id: params.id } });
    if (!client) throw new AuthError('Client not found', 404);

    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File) || file.size === 0) {
      throw new AuthError('No file provided', 400);
    }
    if (file.size > MAX_FILE_BYTES) {
      throw new AuthError('Document must be 10MB or smaller', 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const documentKey = await saveFile(buffer, file.name);

    if (client.documentKey) await deleteFile(client.documentKey);

    const updated = await prisma.client.update({
      where: { id: client.id },
      data: { documentKey, documentName: file.name },
    });

    return NextResponse.json({ client: updated }, { status: 201 });
  } catch (err) {
    return apiError(err);
  }
}
