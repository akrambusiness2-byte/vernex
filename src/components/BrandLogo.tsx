'use client';

import { useState } from 'react';

/**
 * The Vernex logo mark — used beside the "Vernex" wordmark in the header
 * (`Nav.tsx`) and above the sign-in form (`login/page.tsx`). Expects the
 * file at `public/vernex-logo.png` (see README "Branding" for exactly
 * where to add it). Uses a plain `<img>` rather than `next/image`: this
 * asset either exists or it doesn't, and a plain tag makes that failure
 * mode a normal 404 the browser handles itself rather than routing through
 * Next's image-optimization endpoint. If the file is missing, this renders
 * nothing at all (not a fallback wordmark) — the "Vernex" text sitting
 * right next to it already carries the brand name, so there's no need for
 * a second text fallback competing with it.
 */
export function BrandLogo({ size = 32, className = '' }: { size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (failed) return null;

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/vernex-logo.png"
      alt="Vernex"
      width={size}
      height={size}
      className={className}
      style={{ height: size, width: size, objectFit: 'contain' }}
      onError={() => setFailed(true)}
    />
  );
}
