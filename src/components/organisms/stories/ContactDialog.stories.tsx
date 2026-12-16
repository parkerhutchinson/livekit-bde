import { expect, waitFor } from 'storybook/test';

import { DialogButton } from '@/components/atoms/DialogButton';
import { contact } from '@/content/contact';

import preview from '../../../../.storybook/preview';
import { ContactDialog } from '../ContactDialog';
import { SmokeStage } from '../SmokeStage';

const meta = preview.meta({
  component: ContactDialog,
  args: {
    id: 'contact',
    eyebrow: contact.eyebrow,
    headline: contact.headline,
    subhead: contact.subhead,
  },
  argTypes: { id: { control: false } },
  parameters: { layout: 'fullscreen' },
  decorators: [
    (Story) => (
      <SmokeStage className="grid h-200 place-items-center">
        <DialogButton dialogId="contact">Start haunting</DialogButton>
        <Story />
      </SmokeStage>
    ),
  ],
});

export const Closed = meta.story();

/** Opens named by its heading, with every field settled in place. */
export const Open = meta.story({
  tags: ['!autodocs'],
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    const dialog = await canvas.findByRole('dialog', { name: contact.headline });
    // Wait for the entrance to finish, so contrast is checked at full opacity.
    await waitFor(() => expect(dialog.getAnimations({ subtree: true })).toHaveLength(0), {
      timeout: 5000,
    });
    await expect(canvas.getByRole('textbox', { name: 'First name' })).toBeVisible();
  },
});

export const OpenLight = Open.extend({ globals: { theme: 'light' } });
