import Link from 'next/link';
import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

const variants = {
  primary: 'bg-pumpkin-500 text-black',
  secondary: 'border border-fg4',
} as const;

type ButtonOwnProps = {
  /** `primary` for the one main action in a view, `secondary` for anything beside it. */
  variant?: keyof typeof variants;
};
type ButtonAsLink = ButtonOwnProps & ComponentProps<typeof Link>;
type ButtonAsButton = ButtonOwnProps & ComponentProps<'button'> & { href?: never };

export type ButtonProps = ButtonAsLink | ButtonAsButton;

/**
 * The default call-to-action. Renders a link when given `href`, otherwise a `<button>`, and
 * accepts every prop of the element it renders. The label never wraps, so keep it short.
 * A `<button>` needs `type="submit"` to send a form.
 */
export function Button({ variant = 'primary', ...props }: ButtonProps) {
  const className = cn('px-4 py-2 whitespace-nowrap', variants[variant], props.className);

  if (props.href !== undefined) {
    return <Link {...props} className={className} />;
  }

  return <button type="button" {...props} className={className} />;
}
