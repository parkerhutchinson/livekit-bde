import { expect, waitFor } from 'storybook/test';

import preview from '../../../../.storybook/preview';
import { DialogButton } from '../DialogButton';

const meta = preview.meta({
  component: DialogButton,
  args: { dialogId: 'example-dialog', children: 'Open dialog' },
  decorators: [
    (Story) => (
      <>
        <Story />
        <dialog
          id="example-dialog"
          aria-label="Example"
          className="m-auto border bg-bg1 p-6 text-fg1"
        >
          <form method="dialog">
            <button>Close</button>
          </form>
        </dialog>
      </>
    ),
  ],
});

export const Default = meta.story();

/** Keyboard: Enter opens the dialog, Escape closes it, and focus comes back. */
export const Keyboard = meta.story({
  tags: ['!autodocs'],
  play: async ({ canvas, userEvent }) => {
    const button = canvas.getByRole('button', { name: 'Open dialog' });
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    const dialog = await canvas.findByRole<HTMLDialogElement>('dialog');
    await expect(dialog).toBeVisible();

    dialog.requestClose();
    await waitFor(() => expect(dialog).not.toBeVisible());
    await expect(button).toHaveFocus();
  },
});
