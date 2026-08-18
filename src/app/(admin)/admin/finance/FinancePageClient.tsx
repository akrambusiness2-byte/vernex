'use client';

import { useMemo, useState } from 'react';
import type { SerializedFinanceEntry } from '@/types/models';
import { monthKey, monthLabel } from '@/lib/finance';
import { GrossProfitScreen } from './GrossProfitScreen';
import { StatsRow } from './StatsRow';
import { MonthlyBarChart, type MonthBucket } from './MonthlyBarChart';
import { MotivationalFooter } from './MotivationalFooter';
import { FinanceTable } from './FinanceTable';

function greetingForNow(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

// Orchestrates the whole Finance page: owns the entries list (lifted here,
// not in FinanceTable, so the dashboard above reacts live to adds/edits/
// deletes) and derives every monthly aggregate from it. Nothing is
// double-counted or independently editable — the hero figure, stat row,
// and bar chart are all pure functions of the same `entries` array.
export function FinancePageClient({
  initialEntries,
  userName,
}: {
  initialEntries: SerializedFinanceEntry[];
  userName: string;
}) {
  const [entries, setEntries] = useState(initialEntries);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);

  const months: MonthBucket[] = useMemo(() => {
    const map = new Map<string, MonthBucket>();
    for (const e of entries) {
      const key = monthKey(e.entryDate);
      const grossProfit = e.totalPayment - e.totalCost;
      const existing = map.get(key);
      if (existing) {
        existing.total += grossProfit;
        existing.count += 1;
      } else {
        map.set(key, { key, label: monthLabel(e.entryDate), total: grossProfit, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
  }, [entries]);

  const activeMonthKey = selectedMonth ?? months[months.length - 1]?.key ?? null;
  const activeMonth = months.find((m) => m.key === activeMonthKey) ?? null;

  const bestMonth = useMemo(() => {
    const first = months[0];
    if (!first) return null;
    return months.reduce((best, m) => (m.total > best.total ? m : best), first);
  }, [months]);

  const greeting = useMemo(greetingForNow, []);

  return (
    <div className="space-y-5">
      <div className="animate-fade-in">
        <p className="text-xl" style={{ color: 'var(--text-secondary)' }}>
          {greeting} 👋
        </p>
        <p className="font-heading text-3xl font-semibold" style={{ color: 'var(--text-primary)' }}>
          {userName}
        </p>
      </div>

      <GrossProfitScreen amount={activeMonth?.total ?? 0} monthLabel={activeMonth ? activeMonth.label : 'this month'} />

      <StatsRow
        clientsClosed={activeMonth?.count ?? 0}
        bestMonthLabel={bestMonth?.label ?? null}
        bestMonthTotal={bestMonth?.total ?? null}
        avgPerClient={activeMonth && activeMonth.count > 0 ? activeMonth.total / activeMonth.count : null}
      />

      <MonthlyBarChart months={months} selectedKey={activeMonthKey} onSelect={setSelectedMonth} />

      <MotivationalFooter />

      <FinanceTable entries={entries} onEntriesChange={setEntries} />
    </div>
  );
}
