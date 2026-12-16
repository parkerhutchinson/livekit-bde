import { Button } from '@/components/atoms/Button';
import { DialogButton } from '@/components/atoms/DialogButton';
import { cn } from '@/lib/cn';

/** Goes to a page with `href`, or opens a dialog with `dialogId`. */
export type Cta = { label: string } & (
  { href: string; dialogId?: never } | { dialogId: string; href?: never }
);

type CtaGroupProps = {
  /** The main action. Use a `href` to navigate or a `dialogId` to open a dialog. */
  primary: Cta;
  /** A quieter alternative, shown after the main action. */
  secondary?: Cta;
  className?: string;
};

/** A primary call-to-action with an optional secondary one beside it. */
export function CtaGroup({ primary, secondary, className }: CtaGroupProps) {
  return (
    <div className={cn('flex gap-3', className)}>
      <CtaButton cta={primary} variant="primary" />
      {secondary && <CtaButton cta={secondary} variant="secondary" />}
    </div>
  );
}

function CtaButton({ cta, variant }: { cta: Cta; variant: 'primary' | 'secondary' }) {
  if (cta.dialogId !== undefined) {
    return (
      <DialogButton dialogId={cta.dialogId} variant={variant}>
        {cta.label}
      </DialogButton>
    );
  }
  return (
    <Button href={cta.href} variant={variant}>
      {cta.label}
    </Button>
  );
}
