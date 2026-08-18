'use client';

import { useEffect, useState } from 'react';
import { DEFAULT_THEME, isThemeId, type ThemeId } from '@/lib/themes';

/**
 * Reads the live `data-theme` attribute off <html> and stays in sync with
 * it via a MutationObserver — ThemeSelector sets that attribute directly
 * (no custom event), so this is how any other component reacts to a theme
 * change without a page reload. Used by the Finance page to show its
 * Batman-only logo exactly when Batman Mode is active.
 */
export function useCurrentTheme(): ThemeId {
  const [theme, setTheme] = useState<ThemeId>(DEFAULT_THEME);

  useEffect(() => {
    const read = () => {
      const current = document.documentElement.getAttribute('data-theme');
      setTheme(isThemeId(current) ? current : DEFAULT_THEME);
    };
    read();

    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  return theme;
}
