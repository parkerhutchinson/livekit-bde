import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

/** Small mono label that sits above a heading. */
export function Eyebrow({ className, ...props }: ComponentProps<'p'>) {
  return (
    <p
      className={cn('font-mono text-xs text-fgAccent1 uppercase light:text-pumpkin-700', className)}
      {...props}
    />
  );
}
