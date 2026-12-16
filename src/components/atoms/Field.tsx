import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

const controlStyles =
  'w-full border border-fg4 bg-bg1 px-3 py-2 text-base text-fg0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pumpkin-500';

type FieldOwnProps = {
  /** Always visible. Don't use a placeholder in its place. */
  label: string;
  /** The key its value is submitted under. */
  name: string;
};
type FieldAsInput = FieldOwnProps & ComponentProps<'input'> & { as?: 'input' };
type FieldAsTextarea = FieldOwnProps & ComponentProps<'textarea'> & { as: 'textarea' };
type FieldAsSelect = FieldOwnProps & ComponentProps<'select'> & { as: 'select' };

type FieldProps = FieldAsInput | FieldAsTextarea | FieldAsSelect;
type FieldControlProps =
  Omit<FieldAsInput, 'label'> | Omit<FieldAsTextarea, 'label'> | Omit<FieldAsSelect, 'label'>;

/**
 * A labelled text input. Use `as="textarea"` for longer answers, or `as="select"` with
 * `<option>` children for a list of choices. Accepts every prop of the element it renders;
 * `className` goes on the control, not the label.
 */
export function Field({ label, ...props }: FieldProps) {
  return (
    <label className="flex flex-col gap-2">
      <span className="font-mono text-xs text-fg2 uppercase">{label}</span>
      <FieldControl {...props} />
    </label>
  );
}

function FieldControl(props: FieldControlProps) {
  if (props.as === 'textarea') {
    const { as: Tag, className, ...rest } = props;
    return <Tag rows={4} className={cn(controlStyles, className)} {...rest} />;
  }
  if (props.as === 'select') {
    const { as: Tag, className, ...rest } = props;
    return <Tag className={cn(controlStyles, 'h-11', className)} {...rest} />;
  }
  const { as: Tag = 'input', className, ...rest } = props;
  return <Tag type="text" className={cn(controlStyles, className)} {...rest} />;
}
