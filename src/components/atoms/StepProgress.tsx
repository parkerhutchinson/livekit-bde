import { cn } from '@/lib/cn';

type StepProgressProps = {
  /** The current step, counted from 1. */
  step: number;
  /** How many steps there are. */
  total: number;
};

/** "Step 1 of 3", with a bar that fills as the steps are done. Works inside a `<legend>`. */
export function StepProgress({ step, total }: StepProgressProps) {
  return (
    <span className="flex items-center gap-4 font-mono text-xs text-fg2 uppercase">
      <span className="whitespace-nowrap">
        Step {step} of {total}
      </span>
      <span aria-hidden className="flex flex-1 gap-1">
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={cn('h-0.5 flex-1', index < step ? 'bg-pumpkin-500' : 'bg-separator2')}
          />
        ))}
      </span>
    </span>
  );
}
