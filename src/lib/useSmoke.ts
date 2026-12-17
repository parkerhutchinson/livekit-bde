'use client';

import { useEffect, useRef, type RefObject } from 'react';

import { createSmoke, type Smoke, type SmokeLook } from '@/lib/smoke/createSmoke';
import { useCopyAreas } from '@/lib/useCopyAreas';
import { useInView } from '@/lib/useInView';
import { useObstacle } from '@/lib/useObstacle';
import { usePointerOver } from '@/lib/usePointerOver';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useTheme } from '@/lib/useTheme';

/** Reads the theme's smoke tokens. The color has to resolve to a hex. */
function readLook(element: Element): SmokeLook {
  const style = getComputedStyle(element);
  const digits = style.getPropertyValue('--dk-color-smoke').trim().slice(1);
  // Builds shorten colors where they can, such as #000000 to #000.
  const value = parseInt(digits.length === 3 ? digits.replace(/./g, '$&$&') : digits, 16);
  return {
    color: [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255],
    behindCopy: Number(style.getPropertyValue('--dk-smoke-behind-copy')),
    isInk: Number(style.getPropertyValue('--dk-smoke-is-ink')) === 1,
  };
}

/**
 * Runs the smoke on a canvas, gathered into a moon shaped by a black and white image. It follows
 * the pointer, theme and motion preferences, and stays thin near copy. When the obstacle arrives,
 * it bursts the moon and pushes the smoke outward. Pauses off screen, and shows one still frame
 * with reduced motion. Most code should use `SmokeStage` instead.
 *
 * @example
 * const canvasRef = useRef<HTMLCanvasElement>(null);
 * useSmoke(canvasRef, obstacleRef, '/brand/moon.png');
 * return <canvas ref={canvasRef} aria-hidden />;
 */
export function useSmoke(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  obstacleRef: RefObject<Element | null>,
  moonSrc: string,
) {
  const smokeRef = useRef<Smoke | null>(null);
  const reducedMotion = useReducedMotion();
  const inView = useInView(canvasRef);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const smoke = createSmoke(canvas, readLook(canvas));
    smokeRef.current = smoke;

    const image = new Image();
    image.onload = () => smoke?.setMoon(image);
    image.onerror = () => smoke?.setMoon(null);
    image.src = moonSrc;
    return () => {
      image.onload = image.onerror = null;
      smoke?.dispose();
      smokeRef.current = null;
    };
  }, [canvasRef, moonSrc]);

  useEffect(() => {
    smokeRef.current?.setMode(reducedMotion ? 'still' : inView ? 'play' : 'pause');
  }, [reducedMotion, inView]);

  useEffect(() => {
    if (canvasRef.current) smokeRef.current?.setLook(readLook(canvasRef.current));
  }, [canvasRef, theme]);

  useCopyAreas(canvasRef, (areas) => smokeRef.current?.setCopyAreas(areas));
  usePointerOver(canvasRef, ({ x, y }) => smokeRef.current?.stir(x, y));
  useObstacle(canvasRef, obstacleRef, (rect) => smokeRef.current?.setObstacle(rect));
}
