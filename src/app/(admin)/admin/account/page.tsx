import { requireUser } from '@/lib/session';
import { prisma } from '@/lib/db';
import { PasswordForm } from '@/components/PasswordForm';

export default async function AdminAccountPage() {
  const sessionUser = await requireUser();
  const user = await prisma.user.findUniqueOrThrow({ where: { id: sessionUser.id } });

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Account
        </h1>
        <p className="mt-1 text-[13px]" style={{ color: 'var(--text-secondary)' }}>
          Your Vernex team login details.
        </p>
      </div>

      <div className="card space-y-4 p-6">
        <div>
          <p
            className="text-[11px] font-medium uppercase tracking-wide"
            style={{ color: 'var(--text-secondary)' }}
          >
            Name
          </p>
          <p className="text-[13px]" style={{ color: 'var(--text-primary)' }}>
            {user.name}
          </p>
        </div>
        <div>
          <p
            className="text-[11px] font-medium uppercase tracking-wide"
            style={{ color: 'var(--text-secondary)' }}
          >
            Email
          </p>
          <p className="text-[13px]" style={{ color: 'var(--text-primary)' }}>
            {user.email}
          </p>
        </div>
      </div>

      <div className="card p-6">
        <h2 className="mb-4 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          Change password
        </h2>
        <PasswordForm />
      </div>
    </div>
  );
}
