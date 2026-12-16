'use client';

import { useEffect, useMemo, useSyncExternalStore } from 'react';

import { readUtm } from '@/lib/utm';

const STORAGE_KEY = 'dk-utm';

// Browsers can block storage; the form should still work, just without a memory.
function load() {
  try {
    return sessionStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function save(query: string) {
  try {
    sessionStorage.setItem(STORAGE_KEY, query);
  } catch {}
}

/** UTM values as a query string. A new campaign link replaces the saved one whole. */
function getQuery() {
  const utm = readUtm(new URLSearchParams(window.location.search));
  return new URLSearchParams(utm).toString() || load();
}

const subscribe = () => () => {};
const getServerQuery = () => '';

/**
 * The UTM values this visitor arrived with. Remembered until the tab closes, so they
 * survive moving between pages. Empty when there are none.
 *
 * @example
 * const utm = useUtm(); // { utm_source: 'newsletter' }
 * send({ ...answers, ...utm });
 */
export function useUtm() {
  const query = useSyncExternalStore(subscribe, getQuery, getServerQuery);

  useEffect(() => {
    if (query) save(query);
  }, [query]);

  return useMemo(() => readUtm(new URLSearchParams(query)), [query]);
}
