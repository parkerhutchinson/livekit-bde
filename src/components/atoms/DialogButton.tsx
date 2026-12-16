'use client';

import type { ComponentProps } from 'react';

import { Button } from '@/components/atoms/Button';

type DialogButtonProps = Omit<ComponentProps<'button'>, 'onClick'> & {
  /** The `id` of the `<dialog>` to open. */
  dialogId: string;
  /** Same as `Button`. */
  variant?: 'primary' | 'secondary';
};

/**
 * A `Button` that opens a modal dialog, such as `SmokeDialog`, anywhere on the page. Focus
 * returns here when the dialog closes. Does nothing if no dialog has that `id`.
 */
export function DialogButton({ dialogId, ...props }: DialogButtonProps) {
  return (
    <Button
      aria-haspopup="dialog"
      {...props}
      onClick={() => {
        const dialog = document.getElementById(dialogId);
        if (dialog instanceof HTMLDialogElement && !dialog.open) dialog.showModal();
      }}
    />
  );
}
