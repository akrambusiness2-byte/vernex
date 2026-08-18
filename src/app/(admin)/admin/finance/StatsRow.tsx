'use client';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function StatCard({ label, value, delayMs }: { label: string; value: string; delayMs: number }) {
  return (
    <div
      className="card-lift animate-fade-in rounded-xl p-4"
      style={{ background: 'var(--card)', border: '1px solid var(--border)', animationDelay: `${delayMs}ms` }}
    >
      <p className="text-[11px] font-medium uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
        {label}
      </p>
      <p className="font-heading mt-1.5 text-2xl font-semibold" style={{ color: 'var(--text-primary)' }}>
        {value}
      </p>
    </div>
  );
}

// Three small at-a-glance stats beneath the hero figure, all scoped to the
// currently-selected month except "Best month", which is deliberately
// global (your all-time high, not just this month's).
export function StatsRow({
  clientsClosed,
  bestMonthLabel,
  bestMonthTotal,
  avgPerClient,
}: {
  clientsClosed: number;
  bestMonthLabel: string | null;
  bestMonthTotal: number | null;
  avgPerClient: number | null;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      <StatCard label="Clients closed" value={String(clientsClosed)} delayMs={0} />
      <StatCard
        label="Best month"
        value={bestMonthLabel ? `${bestMonthLabel} · ${money.format(bestMonthTotal ?? 0)}` : '—'}
        delayMs={60}
      />
      <StatCard label="Avg / client" value={avgPerClient === null ? '—' : money.format(avgPerClient)} delayMs={120} />
    </div>
  );
}
