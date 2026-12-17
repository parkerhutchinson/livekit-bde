'use client';

import { createContext, use, useRef, type ComponentProps, type RefObject } from 'react';

import { SmokeCanvas } from '@/components/atoms/SmokeCanvas';
import { cn } from '@/lib/cn';

const ObstacleContext = createContext<RefObject<HTMLDialogElement | null> | null>(null);

/**
 * Fills the space behind its children with a moon made of smoke. Put a `SmokeDialog` inside it to have
 * that dialog blow the moon apart when it opens.
 *
 * Put `data-smoke-copy` on the element that holds your copy, and the smoke stays thin
 * behind its children. Children can react to the open dialog with `group-has-[dialog[open]]/stage:*`.
 */
export function SmokeStage({ className, children, ...props }: ComponentProps<'div'>) {
  const obstacleRef = useRef<HTMLDialogElement>(null);

  return (
    <ObstacleContext value={obstacleRef}>
      <div className={cn('group/stage relative isolate', className)} {...props}>
        <SmokeCanvas obstacleRef={obstacleRef} />
        {children}
      </div>
    </ObstacleContext>
  );
}

/**
 * A modal that slides up from below the screen and pushes the smoke aside. Closes with
 * the Close button, Escape or a press outside. Use one per `SmokeStage`.
 */
export function SmokeDialog({
  className,
  children,
  ...props
}: Omit<ComponentProps<'dialog'>, 'ref'>) {
  const dialogRef = use(ObstacleContext);

  return (
    <dialog
      ref={dialogRef}
      onMouseDown={(event) => {
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        const { clientX: x, clientY: y } = event;
        if (x >= left && x <= right && y >= top && y <= bottom) return;
        // Stops the press from taking focus away from the button that opened the dialog.
        event.preventDefault();
        event.currentTarget.close();
      }}
      className={cn(
        'm-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl flex-col gap-8 overflow-y-auto overscroll-contain border bg-bg1 p-6 text-fg1 open:flex sm:p-10',
        // Leaving: quick and accelerating. Entering: slower, settling into place.
        'opacity-0 transition-[translate,scale,opacity,display,overlay] transition-discrete duration-300 ease-in motion-safe:translate-y-[100lvh] motion-safe:scale-95',
        'open:opacity-100 open:duration-900 open:ease-[cubic-bezier(0.22,1,0.36,1)] motion-safe:open:translate-y-0 motion-safe:open:scale-100',
        'starting:open:opacity-0 motion-safe:starting:open:translate-y-[100lvh] motion-safe:starting:open:scale-95',
        // The page dims slowly, so the burst of smoke is seen first.
        'backdrop:bg-bg1 backdrop:opacity-0 backdrop:transition-[opacity,display,overlay] backdrop:transition-discrete backdrop:duration-300',
        'open:backdrop:opacity-35 open:backdrop:duration-1500 starting:open:backdrop:opacity-0',
        className,
      )}
      {...props}
    >
      <button
        type="button"
        onClick={() => dialogRef?.current?.close()}
        className="absolute top-4 right-4 p-2 font-mono text-xs text-fg3 uppercase hover:text-fg1 focus-visible:outline-2 focus-visible:outline-pumpkin-500"
      >
        Close
      </button>
      {children}
    </dialog>
  );
}
