'use client';

import { useEffect, useState } from 'react';

const MESSAGES = [
  'Big things are happening. Keep that momentum going. 🚀',
  "Every client you close compounds — you're building something real.",
  'Consistency beats intensity. Show up, ship, repeat.',
  "You're ahead of where you were last month. Keep stacking wins.",
  'Small, steady gains this month. That adds up fast.',
  "Great work doesn't go unnoticed — keep raising the bar.",
  'One more placement, one more win. Keep pushing.',
  'The pipeline is moving. Trust the process.',
];

function randomIndex(exclude?: number) {
  if (MESSAGES.length <= 1) return 0;
  let i = Math.floor(Math.random() * MESSAGES.length);
  if (i === exclude) i = (i + 1) % MESSAGES.length;
  return i;
}

const ROTATE_MS = 12000;

// Sits at the very bottom of the dashboard, above the raw entries table —
// a light, human touch rather than another data point. Rotates to a fresh
// random line periodically with a short fade, same mechanic as the old
// quote rotator this replaced.
export function MotivationalFooter() {
  const [index, setIndex] = useState<number | null>(null);

  useEffect(() => {
    setIndex(randomIndex());
    const timer = setInterval(() => setIndex((prev) => randomIndex(prev ?? undefined)), ROTATE_MS);
    return () => clearInterval(timer);
  }, []);

  if (index === null) return null;
  const message = MESSAGES[index] ?? MESSAGES[0];
  if (!message) return null;

  return (
    <p
      key={index}
      className="animate-quote-fade py-1 text-center text-[13px] font-medium"
      style={{ color: 'var(--text-secondary)' }}
    >
      {message}
    </p>
  );
}
