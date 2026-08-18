// Board theming. Selecting a theme sets `data-theme` on <html>; every
// themed color in the app (Nav, board, Finance page) is a CSS custom
// property in src/app/globals.css that's scoped under
// `html[data-theme="..."]`, so one attribute change repaints the whole app
// shell — background included — no per-component class maps needed.
// Selection persists to localStorage (see ThemeSelector.tsx) and is
// re-applied before first paint by the inline script in src/app/layout.tsx,
// so both pages always render the same theme with no flash.
//
// Kept intentionally small: 3 color palettes plus Batman Mode as a
// separate toggle (not a 4th color swatch) — see ThemeSelector.tsx, which
// renders the 3 colors inside a single popover and Batman as its own pill.

export type ThemeId = 'blue' | 'green' | 'red' | 'batman';

// The 3 selectable color palettes, shown inside the color-picker popover.
export const COLOR_THEME_ORDER: Exclude<ThemeId, 'batman'>[] = ['blue', 'green', 'red'];

export const THEME_ORDER: ThemeId[] = ['blue', 'green', 'red', 'batman'];

export const THEME_LABELS: Record<ThemeId, string> = {
  blue: 'Blue',
  green: 'Green',
  red: 'Red',
  batman: 'Batman Mode',
};

// Representative swatch color per theme — literal hex, independent of
// whichever theme is currently active. Matches each theme's --accent value
// in globals.css.
export const THEME_SWATCH: Record<ThemeId, string> = {
  blue: '#4f8cf7',
  green: '#2ec88b',
  red: '#e0475c',
  batman: '#FFD700',
};

export const THEME_STORAGE_KEY = 'vernex-board-theme';
// Remembers the last-selected color theme (blue/green/red) so toggling
// Batman Mode off restores it instead of falling back to the default.
export const COLOR_THEME_STORAGE_KEY = 'vernex-board-color-theme';
export const DEFAULT_THEME: ThemeId = 'blue';

const THEME_ID_SET = new Set<string>(THEME_ORDER);

export function isThemeId(value: string | null): value is ThemeId {
  return value !== null && THEME_ID_SET.has(value);
}

export function isColorThemeId(value: string | null): value is Exclude<ThemeId, 'batman'> {
  return value === 'blue' || value === 'green' || value === 'red';
}
