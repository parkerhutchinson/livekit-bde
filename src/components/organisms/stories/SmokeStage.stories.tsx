import { expect, waitFor } from 'storybook/test';

import { DialogButton } from '@/components/atoms/DialogButton';

import preview from '../../../../.storybook/preview';
import { SmokeDialog, SmokeStage } from '../SmokeStage';

const meta = preview.meta({
  component: SmokeStage,
  subcomponents: { SmokeDialog },
  argTypes: { children: { control: false } },
  parameters: { layout: 'fullscreen' },
  args: {
    className: 'grid h-120 place-items-center',
    children: (
      <>
        <DialogButton dialogId="stage-dialog">Open dialog</DialogButton>
        <SmokeDialog id="stage-dialog" aria-label="Example">
          <p>The smoke parts around this box.</p>
        </SmokeDialog>
      </>
    ),
  },
});

/** Open the dialog to send a burst through the smoke. */
export const Default = meta.story();

export const Light = meta.story({ globals: { theme: 'light' } });

/** Closes with the button or a press outside. Focus goes back to the opener each time. */
export const Closing = meta.story({
  tags: ['!autodocs'],
  play: async ({ canvas, userEvent }) => {
    const opener = canvas.getByRole('button', { name: 'Open dialog' });
    const dialog = canvas.getByRole<HTMLDialogElement>('dialog', { hidden: true });

    await userEvent.click(opener);
    await expect(dialog.open).toBe(true);
    await userEvent.click(canvas.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(dialog).not.toBeVisible());
    await expect(opener).toHaveFocus();

    await userEvent.click(opener);
    await userEvent.pointer({ keys: '[MouseLeft]', target: dialog, coords: { x: 1, y: 1 } });
    await waitFor(() => expect(dialog).not.toBeVisible());
    await expect(opener).toHaveFocus();
  },
});
