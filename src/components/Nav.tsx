import Link from 'next/link';
import { BrandLogo } from './BrandLogo';
import { SignOutButton } from './SignOutButton';

// Uses the same theme tokens as the board and Finance page, so switching
// themes repaints the header too — not just the page content. Full-bleed
// flex layout (no centered max-width wrapper): the wordmark is pinned to
// the extreme left edge of the viewport, the nav links stay visually
// centered via flex-1 + justify-center, and account/sign-out are pinned to
// the extreme right edge.
export function Nav({
  links,
  userName,
}: {
  links: { href: string; label: string }[];
  userName: string;
}) {
  return (
    <header
      className="border-b transition-colors"
      style={{ background: 'var(--nav-bg)', borderColor: 'var(--border)' }}
    >
      <div className="flex items-center px-4 py-3.5 sm:px-6">
        <div className="flex flex-1 items-center justify-start gap-2">
          <BrandLogo size={32} />
          <span
            className="font-heading text-lg font-semibold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Vernex
          </span>
        </div>

        <nav className="hidden shrink-0 gap-6 sm:flex">
          {links
            .filter((link) => link.label !== 'Account')
            .map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="text-[13px] font-medium transition-colors hover:opacity-100"
                style={{ color: 'var(--text-secondary)' }}
              >
                {link.label}
              </Link>
            ))}
        </nav>

        <div className="flex flex-1 items-center justify-end gap-4">
          <Link
            href="/admin/account"
            className="hidden text-[13px] transition-colors hover:opacity-100 sm:inline"
            style={{ color: 'var(--text-secondary)' }}
          >
            {userName}
          </Link>
          <SignOutButton />
        </div>
      </div>

      <nav
        className="flex gap-4 overflow-x-auto border-t px-4 py-2 sm:hidden"
        style={{ borderColor: 'var(--border)' }}
      >
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="whitespace-nowrap text-[13px] font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
