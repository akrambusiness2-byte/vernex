import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/session';
import { readFile } from '@/lib/storage';

const CONTENT_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  txt: 'text/plain',
  md: 'text/markdown',
  rtf: 'application/rtf',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
};

// Serves a client's attached image or document. Admin-only tool: any signed
// in user may view any attachment (there's no per-record ownership here,
// just "is this an authenticated Vernex team member").
export async function GET(
  _req: NextRequest,
  { params }: { params: { clientId: string; kind: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  if (params.kind !== 'image' && params.kind !== 'document') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const client = await prisma.client.findUnique({ where: { id: params.clientId } });
  if (!client) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const key = params.kind === 'image' ? client.imageKey : client.documentKey;
  const fileName = params.kind === 'image' ? client.imageName : client.documentName;
  if (!key) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const data = await readFile(key);
  if (!data) {
    return NextResponse.json({ error: 'File not found' }, { status: 404 });
  }

  const ext = key.split('.').pop()?.toLowerCase() ?? '';
  const contentType = CONTENT_TYPES[ext] ?? 'application/octet-stream';

  return new NextResponse(new Uint8Array(data), {
    headers: {
      'Content-Type': contentType,
      'Content-Disposition': `inline; filename="${(fileName ?? 'file').replace(/"/g, '')}"`,
      'Cache-Control': 'private, max-age=0, no-store',
    },
  });
}
