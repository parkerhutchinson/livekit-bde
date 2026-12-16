'use client';

import { useEffect, useEffectEvent, type RefObject } from 'react';

import type { Obstacle } from '@/lib/smoke/createSmoke';

/**
 * Reports an element's bounding box relative to a surface, in CSS pixels, whenever a
 * transition, scroll or resize moves one over the other. Reports `null` while the element
 * isn't displayed, such as a closed dialog.
 *
 * @example
 * useObstacle(canvasRef, dialogRef, (rect) => smoke.setObstacle(rect));
 */
export function useObstacle(
  surfaceRef: RefObject<Element | null>,
  obstacleRef: RefObject<Element | null>,
  onMove: (rect: Obstacle | null) => void,
) {
  const measure = useEffectEvent(() => {
    const surface = surfaceRef.current?.getBoundingClientRect();
    const rect = obstacleRef.current?.getBoundingClientRect();
    if (!surface || !rect?.width) {
      onMove(null);
      return null;
    }
    const obstacle = {
      x: rect.left - surface.left,
      y: rect.top - surface.top,
      width: rect.width,
      height: rect.height,
    };
    onMove(obstacle);
    return obstacle.y;
  });

  useEffect(() => {
    let frame = 0;
    let lastY: number | null = null;
    let stillFrames = 0;

    function follow() {
      const y = measure();
      const moved = y !== null && lastY !== null && Math.abs(y - lastY) > 0.05;
      stillFrames = moved ? 0 : stillFrames + 1;
      lastY = y;
      const isAnimating = obstacleRef.current?.getAnimations().length;
      frame = isAnimating || stillFrames < 10 ? requestAnimationFrame(follow) : 0;
    }

    const listener = () => {
      stillFrames = 0;
      if (!frame) frame = requestAnimationFrame(follow);
    };
    // Reports once on observe, then on every change of size.
    const observer = new ResizeObserver(listener);
    for (const element of [surfaceRef.current, obstacleRef.current]) {
      if (element) observer.observe(element);
    }
    const obstacle = obstacleRef.current;
    obstacle?.addEventListener('transitionrun', listener);
    window.addEventListener('scroll', listener, { passive: true });
    window.addEventListener('resize', listener);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      obstacle?.removeEventListener('transitionrun', listener);
      window.removeEventListener('scroll', listener);
      window.removeEventListener('resize', listener);
    };
  }, [surfaceRef, obstacleRef]);
}
