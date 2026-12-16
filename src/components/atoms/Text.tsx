import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

/** Supporting copy, such as a subhead. */
export function Text({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('max-w-xl text-lg text-pretty text-fg2', className)} {...props} />;
}
