import { put, del } from '@vercel/blob';
import { randomUUID } from 'crypto';
import path from 'path';

/**
 * Client attachment storage (images, documents), backed by Vercel Blob.
 *
 * The installed @vercel/blob version's `put()` only supports `access:
 * 'public'` (a per-call 'private' option is a newer API not in this
 * version's types). A public blob's URL IS fetchable by anyone who has it —
 * but that URL is never sent to the browser: `saveFile` returns it to the
 * server only, it's stored in Postgres, and `/api/admin/files/[clientId]/
 * [kind]` (the only client-facing route) checks the caller is signed in,
 * then fetches the blob server-side and streams the bytes back. The blob
 * path itself also includes a random UUID, so it isn't guessable. This is a
 * materially weaker guarantee than true private storage — if you need that,
 * upgrade `@vercel/blob` and pass `access: 'private'` to both `put()` and a
 * `get()`-based `readFile`.
 */

const ALLOWED_EXTENSIONS = [
  // documents
  '.pdf',
  '.doc',
  '.docx',
  '.txt',
  '.md',
  '.rtf',
  // images
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.webp',
];

function safeExtension(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase();
  return ALLOWED_EXTENSIONS.includes(ext) ? ext : '';
}

/** Saves a file buffer and returns an opaque key (the blob's URL) used to retrieve it later. */
export async function saveFile(buffer: Buffer, originalName: string): Promise<string> {
  const pathname = `attachments/${randomUUID()}${safeExtension(originalName)}`;
  const blob = await put(pathname, buffer, {
    access: 'public',
    addRandomSuffix: false,
  });
  return blob.url;
}

/** Reads back a previously saved file. Returns null if it doesn't exist. */
export async function readFile(key: string): Promise<Buffer | null> {
  try {
    const res = await fetch(key);
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch {
    return null;
  }
}

export async function deleteFile(key: string): Promise<void> {
  try {
    await del(key);
  } catch {
    // Already gone — nothing to do.
  }
}
