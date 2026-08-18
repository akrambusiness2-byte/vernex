'use client';

import { signOut } from 'next-auth/react';

// Rendered inside Nav, which always has a dark themed background
// (--nav-bg) — uses the primary/secondary text tokens directly rather than
// the generic .btn-ghost, since the nav bar's own contrast needs are
// slightly different from a content-surface button.
export function SignOutButton() {
  return (
    <button
      type="button"
      onClick={() => signOut({ callbackUrl: '/login' })}
      className="rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors"
      style={{ borderColor: 'var(--text-secondary)', color: 'var(--text-primary)' }}
    >
      Sign out
    </button>
  );
}
