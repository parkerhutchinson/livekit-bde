'use client';

import { useSyncExternalStore } from 'react';

export type Theme = 'dark' | 'light';

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-dk-theme'],
  });
  return () => observer.disconnect();
}

function getTheme(): Theme {
  return document.documentElement.dataset.dkTheme === 'light' ? 'light' : 'dark';
}

function getServerTheme(): Theme {
  return 'dark';
}

/**
 * Reads and toggles the page theme. `data-dk-theme` on `<html>` is the source of truth, so
 * every component that calls this stays in step. Only needed when the theme changes what
 * is rendered; for colours, use the semantic tokens.
 *
 * @example
 * const { theme, toggleTheme } = useTheme();
 */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, getTheme, getServerTheme);

  function toggleTheme() {
    document.documentElement.dataset.dkTheme = theme === 'dark' ? 'light' : 'dark';
  }

  return { theme, toggleTheme };
}
