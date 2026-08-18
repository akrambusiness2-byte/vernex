'use client';

import { useEffect, useRef, useState } from 'react';
import {
  COLOR_THEME_ORDER,
  COLOR_THEME_STORAGE_KEY,
  THEME_LABELS,
  THEME_SWATCH,
  THEME_STORAGE_KEY,
  DEFAULT_THEME,
  isThemeId,
  isColorThemeId,
  type ThemeId,
} from '@/lib/themes';

// Self-contained: applies the theme directly to <html data-theme="..."> and
// persists it, so every themed component elsewhere in the app (Nav, board,
// Finance page) just picks up the new CSS variable values automatically —
// no theme prop threading required, and both pages always stay in sync
// since they read the same localStorage key and the same <html> attribute.
//
// UI is two pieces: a single color-picker button that opens a small
// animated popover with the 3 color palettes, and a separate Batman Mode
// toggle pill next to it. Batman isn't one of the popover's color choices
// — it's a distinct mode that overlays whichever color was last selected;
// toggling it off restores that color rather than falling back to blue.
export function ThemeSelector() {
  const [theme, setTheme] = useState<ThemeId>(DEFAULT_THEME);
  const [open, setOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const current = document.documentElement.getAttribute('data-theme');
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    const initial = isThemeId(current) ? current : isThemeId(saved) ? saved : DEFAULT_THEME;
    setTheme(initial);
    document.documentElement.setAttribute('data-theme', initial);
  }, []);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  function apply(next: ThemeId) {
    setTheme(next);
    document.documentElement.setAttribute('data-theme', next);
    window.localStorage.setItem(THEME_STORAGE_KEY, next);
  }

  function selectColor(id: (typeof COLOR_THEME_ORDER)[number]) {
    apply(id);
    window.localStorage.setItem(COLOR_THEME_STORAGE_KEY, id);
    setOpen(false);
  }

  function toggleBatman() {
    if (theme === 'batman') {
      const saved = window.localStorage.getItem(COLOR_THEME_STORAGE_KEY);
      apply(isColorThemeId(saved) ? saved : DEFAULT_THEME);
    } else {
      apply('batman');
    }
  }

  const isBatman = theme === 'batman';
  const swatchColor = THEME_SWATCH[theme];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[11px] font-medium uppercase tracking-wide" style={{ color: 'var(--text-secondary)' }}>
        Theme
      </span>

      <div className="relative" ref={popoverRef}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="true"
          aria-expanded={open}
          className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors"
          style={{ background: 'var(--surface)', color: 'var(--text-primary)', borderColor: 'var(--border)' }}
        >
          <span
            className="h-3 w-3 rounded-full ring-1"
            style={{ background: isBatman ? THEME_SWATCH.blue : swatchColor, boxShadow: `0 0 0 2px var(--card)` }}
            aria-hidden
          />
          Color
          <span
            aria-hidden
            className="text-[9px] transition-transform"
            style={{ transform: open ? 'rotate(180deg)' : 'rotate(0deg)', color: 'var(--text-secondary)' }}
          >
            ▲
          </span>
        </button>

        {open && (
          <div
            className="animate-popover-in absolute bottom-full left-0 z-20 mb-2 flex flex-col gap-1 rounded-xl border p-1.5 shadow-lg"
            style={{ background: 'var(--card)', borderColor: 'var(--border-strong)', minWidth: 148 }}
          >
            {COLOR_THEME_ORDER.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => selectColor(id)}
                className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] font-medium transition-colors"
                style={
                  !isBatman && theme === id
                    ? { background: 'var(--accent)', color: 'var(--accent-contrast)' }
                    : { color: 'var(--text-primary)' }
                }
                onMouseEnter={(e) => {
                  if (isBatman || theme !== id) e.currentTarget.style.background = 'var(--surface)';
                }}
                onMouseLeave={(e) => {
                  if (isBatman || theme !== id) e.currentTarget.style.background = 'transparent';
                }}
              >
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: THEME_SWATCH[id] }} aria-hidden />
                {THEME_LABELS[id]}
              </button>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={toggleBatman}
        className="flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors"
        style={
          isBatman
            ? { background: 'var(--accent)', color: 'var(--accent-contrast)', borderColor: 'transparent' }
            : { background: 'var(--surface)', color: 'var(--text-secondary)', borderColor: 'var(--border)' }
        }
        title="Batman Mode is a separate mode, not a color — toggling it off restores your last color theme"
      >
        🦇 Batman Mode
      </button>
    </div>
  );
}
