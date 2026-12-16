import Link from 'next/link';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

/** Quiet mono link for site navigation. */
export function NavLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      className={cn('font-mono text-xs text-fg3 uppercase hover:text-fg1', className)}
      {...props}
    />
  );
}
