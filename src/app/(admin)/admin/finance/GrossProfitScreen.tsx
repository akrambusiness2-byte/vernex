'use client';

import { useEffect, useRef, useState } from 'react';
import { useCurrentTheme } from '@/lib/useCurrentTheme';

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

// Eases a displayed number toward the real total whenever it changes,
// instead of snapping — a quiet, premium touch on the focal figure of the
// whole page rather than a gimmick (short duration, no bounce/overshoot).
function useAnimatedNumber(target: number, durationMs = 700) {
  const [value, setValue] = useState(target);
  const fromRef = useRef(target);
  const startRef = useRef<number | null>(null);
  const frameRef = useRef<number>();

  useEffect(() => {
    fromRef.current = value;
    startRef.current = null;
    const from = fromRef.current;

    function tick(now: number) {
      if (startRef.current === null) startRef.current = now;
      const elapsed = now - startRef.current;
      const t = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(from + (target - from) * eased);
      if (t < 1) frameRef.current = requestAnimationFrame(tick);
    }

    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, durationMs]);

  return value;
}

/**
 * The hero "TV screen" panel: full-width and centered at the top of the
 * dashboard, sized to be the unambiguous focal point — a bezel around a
 * dark screen area showing the selected month's gross profit, huge and
 * bold, with a 3D text treatment (see .gross-profit-3d in globals.css).
 * In Batman Mode only, the attached bat logo renders as a low-opacity
 * watermark directly behind the figure (see public/batman-logo.png in the
 * README) — scoped to this panel, not the whole page.
 */
export function GrossProfitScreen({
  amount,
  monthLabel,
}: {
  amount: number;
  monthLabel: string;
}) {
  const theme = useCurrentTheme();
  const animated = useAnimatedNumber(amount);

  return (
    <div
      className="relative w-full overflow-hidden rounded-2xl p-2"
      style={{ background: 'var(--nav-bg, var(--bg))', border: '2px solid var(--border)' }}
    >
      <div
        className="relative flex min-h-[300px] w-full flex-col items-center justify-center overflow-hidden rounded-xl px-8 py-16 sm:min-h-[360px]"
        style={{
          background:
            'radial-gradient(ellipse at 50% 30%, color-mix(in srgb, var(--accent) 10%, var(--surface)) 0%, var(--bg) 70%)',
          border: '2px solid var(--border)',
        }}
      >
        <div
          className="pointer-events-none absolute inset-0 animate-glow-pulse"
          style={{
            background:
              'radial-gradient(ellipse 60% 40% at 50% 20%, color-mix(in srgb, var(--accent) 16%, transparent), transparent 70%)',
          }}
        />

        {theme === 'batman' && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src="/batman-logo.png"
            alt=""
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 z-0 w-2/3 max-w-md -translate-x-1/2 -translate-y-1/2 opacity-10"
            style={{ objectFit: 'contain' }}
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        )}

        <p
          className="relative z-10 text-[12px] font-semibold uppercase tracking-[0.28em]"
          style={{ color: 'var(--text-secondary)' }}
        >
          Total gross profit — {monthLabel}
        </p>
        {/* Premium 3D text treatment: Space Grotesk (a bold geometric
            display face, distinct from the rest of the app's typography)
            plus .gross-profit-3d's layered-shadow extrusion, with a gentle
            float so the figure reads as alive without being gimmicky. */}
        <p className="font-display animate-figure-float gross-profit-3d relative z-10 mt-3 text-center text-6xl font-bold tabular-nums tracking-tight sm:text-8xl">
          {money.format(animated)}
        </p>
      </div>
    </div>
  );
}
