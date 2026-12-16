import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

type HeadingProps = ComponentProps<'h1'> & {
  /** Heading level. Pick it for the page outline, not for its size. */
  as?: 'h1' | 'h2' | 'h3';
};

/**
 * Display heading. Pass the text as one string; the browser balances the lines. To change
 * the size, pass a `text-*` class rather than a different level.
 */
export function Heading({ as: Tag = 'h2', className, ...props }: HeadingProps) {
  return (
    <Tag className={cn('font-display text-5xl text-balance text-fg0', className)} {...props} />
  );
}
