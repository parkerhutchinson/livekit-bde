'use client';

import { useTheme } from '@/lib/useTheme';

/**
 * Switches the whole page between dark and light. A dev helper for checking work in both
 * themes: the choice isn't saved, so reloading returns to dark.
 */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="font-mono text-xs text-fg3 uppercase hover:text-fg1"
    >
      Theme: {theme}
    </button>
  );
}
