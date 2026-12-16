import { expect } from 'storybook/test';

import { contact } from '@/content/contact';

import preview from '../../../../.storybook/preview';
import { ChoiceGroup } from '../ChoiceGroup';

const meta = preview.meta({
  component: ChoiceGroup,
  args: {
    label: 'How do you prefer to be haunted?',
    name: 'haunting',
    options: contact.hauntings,
  },
});

export const NothingChosen = meta.story();

export const Chosen = meta.story({ args: { defaultValue: contact.hauntings[1] } });

export const Light = meta.story({
  args: { defaultValue: contact.hauntings[1] },
  globals: { theme: 'light' },
});

export const LongOptions = meta.story({
  args: {
    options: ['A cold spot that follows you from room to room', 'No', 'Doors, slowly, at night'],
  },
  decorators: [
    (Story) => (
      <div className="w-80">
        <Story />
      </div>
    ),
  ],
});

/** Keyboard: Space chooses, then arrows move between options. */
export const Keyboard = meta.story({
  tags: ['!autodocs'],
  play: async ({ canvas, userEvent }) => {
    const options = canvas.getAllByRole('radio');
    await userEvent.tab();
    await userEvent.keyboard(' ');
    await expect(options[0]).toBeChecked();
    await userEvent.keyboard('{ArrowDown}');
    await expect(options[1]).toBeChecked();
    await expect(options[1]).toHaveFocus();
  },
});
