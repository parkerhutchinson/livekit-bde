'use client';

import { useRef, type RefObject } from 'react';

import { cn } from '@/lib/cn';
import { useSmoke } from '@/lib/useSmoke';

type SmokeCanvasProps = {
  /** An element that moves over the canvas. Its arrival blows the moon apart. */
  obstacleRef: RefObject<Element | null>;
  /**
   * A square black and white image of the moon, filling the square, on black. Particles
   * gather in its light on dark pages, and in its shadows on light ones.
   */
  moonSrc?: string;
  className?: string;
};

/**
 * A decorative moon made of smoke, in drifting wisps dusted with fine particles. The pointer
 * pushes it all around. The moon pulls itself back together after being stirred or blown apart. Fills its nearest positioned
 * parent; give that parent `relative isolate` so the smoke stays behind its content.
 *
 * It drifts for a few seconds, settles, and wakes when stirred. With reduced motion it
 * is a still image, and without WebGL2 it is simply empty.
 */
export function SmokeCanvas({
  obstacleRef,
  moonSrc = '/brand/moon.png',
  className,
}: SmokeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useSmoke(canvasRef, obstacleRef, moonSrc);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className={cn(
        'pointer-events-none absolute inset-0 -z-10 size-full transition-opacity duration-1000 ease-out motion-reduce:transition-none starting:opacity-0',
        className,
      )}
    />
  );
}
