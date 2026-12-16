'use client';

import { useEffect, useRef, type RefObject } from 'react';

import { createSmoke, type RGB, type Smoke } from '@/lib/smoke/createSmoke';
import { useInView } from '@/lib/useInView';
import { useObstacle } from '@/lib/useObstacle';
import { usePointerOver } from '@/lib/usePointerOver';
import { useReducedMotion } from '@/lib/useReducedMotion';

/** Reads a hex color token, such as `--dk-color-pumpkin-500`, as 0–1 channels. */
function readColor(element: Element, token: string): RGB {
  const hex = getComputedStyle(element).getPropertyValue(token).trim();
  const value = parseInt(hex.slice(1), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

/**
 * Runs the smoke on a canvas: follows the pointer and motion preferences, and parts
 * around the obstacle as it moves over the canvas. Pauses off screen, and shows one still
 * frame with reduced motion. Most code should use `SmokeStage` instead.
 *
 * @example
 * const canvasRef = useRef<HTMLCanvasElement>(null);
 * useSmoke(canvasRef, obstacleRef);
 * return <canvas ref={canvasRef} aria-hidden />;
 */
export function useSmoke(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  obstacleRef: RefObject<Element | null>,
) {
  const smokeRef = useRef<Smoke | null>(null);
  const reducedMotion = useReducedMotion();
  const inView = useInView(canvasRef);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const smoke = createSmoke(canvas, readColor(canvas, '--dk-color-pumpkin-500'));
    smokeRef.current = smoke;
    return () => {
      smoke?.dispose();
      smokeRef.current = null;
    };
  }, [canvasRef]);

  useEffect(() => {
    smokeRef.current?.setMode(reducedMotion ? 'still' : inView ? 'play' : 'pause');
  }, [reducedMotion, inView]);

  usePointerOver(canvasRef, ({ x, y }) => smokeRef.current?.stir(x, y));
  useObstacle(canvasRef, obstacleRef, (rect) => smokeRef.current?.setObstacle(rect));
}
