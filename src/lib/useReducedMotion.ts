'use client';

import { useSyncExternalStore } from 'react';

const query = '(prefers-reduced-motion: reduce)';

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

/**
 * Whether the visitor has asked for less motion. Updates if they change the setting. Only
 * needed for motion run from JavaScript; in CSS, use Tailwind's `motion-safe:` variants.
 *
 * @example
 * const reducedMotion = useReducedMotion();
 * useEffect(() => (reducedMotion ? undefined : startLoop()), [reducedMotion]);
 */
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}
