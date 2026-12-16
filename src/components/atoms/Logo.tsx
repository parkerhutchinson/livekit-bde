import { cn } from '@/lib/cn';

type LogoProps = {
  /** Width and height of the mark, in pixels. */
  size?: number;
  /** `mark` is the pumpkin alone; `lockup` adds the DeadKit name. */
  variant?: 'mark' | 'lockup';
  className?: string;
};

/**
 * The DeadKit pumpkin, alone or with the name. `size` scales the mark only; the name stays
 * at navigation size.
 */
export function Logo({ size = 28, variant = 'mark', className }: LogoProps) {
  const isLockup = variant === 'lockup';

  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/pumpkin.svg" alt={isLockup ? '' : 'DeadKit'} width={size} height={size} />
      {isLockup && <span className="font-display text-lg font-semibold text-fg0">DeadKit</span>}
    </span>
  );
}
