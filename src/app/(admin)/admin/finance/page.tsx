import { prisma } from '@/lib/db';
import { requireUser } from '@/lib/session';
import { FinancePageClient } from './FinancePageClient';

// Finance: a per-client revenue/cost ledger feeding a dashboard (greeting,
// hero gross-profit figure, stat cards, monthly bar chart / month
// selector, motivational line) — see FinancePageClient for how the
// dashboard derives everything from the same entries array. Gross profit
// is computed client- and server-side from totalPayment - totalCost, never
// stored, so it can't drift.
export default async function FinancePage() {
  const user = await requireUser();

  const entries = await prisma.financeEntry.findMany({ orderBy: { entryDate: 'asc' } });

  return (
    <div>
      <div className="mb-4 animate-fade-in">
        <h1 className="font-heading text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          Finance
        </h1>
      </div>

      <FinancePageClient
        initialEntries={JSON.parse(JSON.stringify(entries))}
        userName={user.name ?? user.email ?? 'there'}
      />
    </div>
  );
}
