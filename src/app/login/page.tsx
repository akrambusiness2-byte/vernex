import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/session';
import { BrandLogo } from '@/components/BrandLogo';
import { LoginForm } from './LoginForm';

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect('/admin');

  return (
    <main
      className="flex min-h-screen items-center justify-center px-4"
      style={{ background: 'var(--bg-glow), var(--bg)' }}
    >
      <div className="w-full max-w-sm animate-fade-in">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandLogo size={56} className="mb-3" />
          <div
            className="font-heading text-2xl font-semibold tracking-tight"
            style={{ color: 'var(--text-primary)' }}
          >
            Vernex
          </div>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            CRM Board
          </p>
        </div>
        <div className="card p-8">
          <h1 className="font-heading mb-1 text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
            Sign in
          </h1>
          <p className="mb-6 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Internal team access only.
          </p>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
