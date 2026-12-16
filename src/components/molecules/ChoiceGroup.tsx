import { cn } from '@/lib/cn';

type ChoiceGroupProps = {
  /** The question. Announced before each option. */
  label: string;
  /** The key the chosen option is submitted under. Must be unique within the form. */
  name: string;
  /** Shown to the visitor and submitted as they are, so each must be different. */
  options: readonly string[];
  /** The option chosen at first. Leave it out to start with none. */
  defaultValue?: string;
  className?: string;
};

/** Pick one from a few options, all visible at once. For longer lists use a select `Field`. */
export function ChoiceGroup({ label, name, options, defaultValue, className }: ChoiceGroupProps) {
  return (
    <fieldset className={cn('min-w-0', className)}>
      <legend className="mb-2 font-mono text-xs text-fg2 uppercase">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => (
          <label
            key={option}
            className="flex cursor-pointer items-center gap-3 border border-fg4 px-3 py-2 text-fg0 has-checked:border-pumpkin-500 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-pumpkin-500"
          >
            <input
              type="radio"
              name={name}
              value={option}
              defaultChecked={option === defaultValue}
              className="accent-pumpkin-500 outline-none"
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
