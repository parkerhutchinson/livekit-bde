'use client';

import { useRef, type RefObject } from 'react';

import { cn } from '@/lib/cn';
import { useSmoke } from '@/lib/useSmoke';

type SmokeCanvasProps = {
  /** An element that moves over the canvas. Smoke parts around it. */
  obstacleRef: RefObject<Element | null>;
  className?: string;
};

/**
 * Decorative smoke that the pointer pushes around. Fills its nearest positioned
 * parent; give that parent `relative isolate` so the smoke stays behind its content.
 *
 * It drifts for a few seconds, settles, and wakes when stirred. With reduced motion it
 * is a still image, and without WebGL2 it is simply empty.
 */
export function SmokeCanvas({ obstacleRef, className }: SmokeCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useSmoke(canvasRef, obstacleRef);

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
