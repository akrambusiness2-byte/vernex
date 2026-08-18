import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { Nav } from '@/components/Nav';

const LINKS = [
  { href: '/admin', label: 'CRM Board' },
  { href: '/admin/finance', label: 'Finance' },
  { href: '/admin/account', label: 'Account' },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <div className="min-h-screen transition-colors" style={{ background: 'var(--bg)' }}>
      <Nav links={LINKS} userName={user.name ?? user.email ?? ''} />
      <main className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6">{children}</main>
    </div>
  );
}
