'use client';

import { useEffect, useEffectEvent, type RefObject } from 'react';

type PointerPoint = {
  /** CSS pixels from the element's left edge. */
  x: number;
  /** CSS pixels from the element's top edge. */
  y: number;
};

/**
 * Reports mouse, pen and touch movement over an element, even when it sits behind
 * other content and never receives pointer events itself.
 *
 * @example
 * const ref = useRef<HTMLCanvasElement>(null);
 * usePointerOver(ref, ({ x, y }) => draw(x, y));
 */
export function usePointerOver(
  ref: RefObject<Element | null>,
  onPointer: (point: PointerPoint) => void,
) {
  const report = useEffectEvent((event: PointerEvent) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
    onPointer({ x, y });
  });

  useEffect(() => {
    const listener = (event: PointerEvent) => report(event);
    window.addEventListener('pointermove', listener, { passive: true });
    return () => {
      window.removeEventListener('pointermove', listener);
    };
  }, []);
}
