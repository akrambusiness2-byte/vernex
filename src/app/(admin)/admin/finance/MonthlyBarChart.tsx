'use client';

import { useEffect, useState } from 'react';

export type MonthBucket = { key: string; label: string; total: number; count: number };

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });

/**
 * "Your gross profit by month" — a clean custom bar chart (no charting
 * library; the design-token colors and animation needs here are simple
 * enough that plain divs are more reliable than wiring up a 3rd-party
 * chart's theming). Doubles as the month selector: each bar is a button —
 * clicking one filters the hero figure and stat row to that month. Bars
 * animate up from zero on mount rather than popping in at full height.
 */
export function MonthlyBarChart({
  months,
  selectedKey,
  onSelect,
}: {
  months: MonthBucket[];
  selectedKey: string | null;
  onSelect: (key: string) => void;
}) {
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setGrown(true), 50);
    return () => clearTimeout(t);
  }, []);

  const maxTotal = Math.max(1, ...months.map((m) => Math.max(m.total, 0)));

  return (
    <div
      className="animate-fade-in rounded-xl p-4"
      style={{ background: 'var(--card)', border: '1px solid var(--border)' }}
    >
      <p className="mb-4 text-[11px] font-medium uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
        Your gross profit by month
      </p>

      {months.length === 0 ? (
        <p className="py-6 text-center text-[13px]" style={{ color: 'var(--text-secondary)' }}>
          No entries yet — add a client below to start building this chart.
        </p>
      ) : (
        <div className="flex items-end gap-2 sm:gap-3" style={{ height: 160 }}>
          {months.map((m) => {
            const isSelected = m.key === selectedKey;
            const heightPct = Math.max(4, (Math.max(m.total, 0) / maxTotal) * 100);
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => onSelect(m.key)}
                className="group flex flex-1 flex-col items-center justify-end gap-1.5 rounded-t-md transition-opacity"
                style={{ height: '100%' }}
                title={`${m.label}: ${money.format(m.total)}`}
              >
                <span
                  className="text-[11px] font-semibold tabular-nums transition-opacity"
                  style={{ color: isSelected ? 'var(--accent)' : 'var(--text-secondary)' }}
                >
                  {money.format(m.total)}
                </span>
                <span
                  className="w-full rounded-t-md transition-[height,filter] duration-700 ease-out"
                  style={{
                    height: grown ? `${heightPct}%` : '0%',
                    minHeight: 4,
                    background: isSelected
                      ? 'linear-gradient(180deg, var(--accent), var(--accent-2))'
                      : 'var(--border-strong)',
                    filter: isSelected ? 'none' : 'saturate(0.7)',
                  }}
                />
                <span
                  className="text-[11px] font-medium"
                  style={{ color: isSelected ? 'var(--text-primary)' : 'var(--text-secondary)' }}
                >
                  {m.label}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
