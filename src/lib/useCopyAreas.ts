'use client';

import { useEffect, useEffectEvent, type RefObject } from 'react';

import type { Obstacle } from '@/lib/smoke/createSmoke';

/**
 * Finds the copy that sits over a surface and reports the box around each piece, in CSS
 * pixels, on load and whenever one changes size. Copy is every child of the element marked
 * `data-smoke-copy` beside the surface.
 *
 * @example
 * useCopyAreas(canvasRef, (areas) => smoke.setCopyAreas(areas));
 */
export function useCopyAreas(
  surfaceRef: RefObject<Element | null>,
  onChange: (areas: Obstacle[]) => void,
) {
  const report = useEffectEvent((copy: Element[]) => {
    const surface = surfaceRef.current?.getBoundingClientRect();
    if (!surface) return;
    onChange(
      copy.map((element) => {
        const { left, top, width, height } = element.getBoundingClientRect();
        return { x: left - surface.left, y: top - surface.top, width, height };
      }),
    );
  });

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;
    const copy = [...(surface.parentElement?.querySelectorAll('[data-smoke-copy] > *') ?? [])];
    // Reports once on observe, then when fonts load, text wraps or the surface resizes.
    const observer = new ResizeObserver(() => report(copy));
    for (const element of [surface, ...copy]) observer.observe(element);
    return () => observer.disconnect();
  }, [surfaceRef]);
}
