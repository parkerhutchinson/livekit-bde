import { expect, fn } from 'storybook/test';

import preview from '../../../../.storybook/preview';
import { Button } from '../Button';

const meta = preview.meta({
  component: Button,
  args: { children: 'Start haunting', variant: 'primary' },
  // Hide the many props inherited from Next's `Link`.
  parameters: { controls: { include: ['variant', 'children', 'href'] } },
  argTypes: {
    href: { control: 'text' },
    variant: { control: 'inline-radio', options: ['primary', 'secondary'] },
  },
});

export const Primary = meta.story({});

export const Secondary = meta.story({ args: { variant: 'secondary', children: 'Read the docs' } });

/** With `href` it is a real link, so it can be opened in a new tab. */
export const AsLink = meta.story({
  args: { href: '/tokens', children: 'See the tokens' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('link', { name: 'See the tokens' })).toHaveAttribute(
      'href',
      '/tokens',
    );
  },
});

export const Disabled = meta.story({ args: { disabled: true } });

export const Light = meta.story({ globals: { theme: 'light' } });

/** The label stays on one line, even when its container is too narrow. */
export const LongLabel = meta.story({
  args: { children: 'Summon everyone who has ever lived here' },
  decorators: [
    (Story) => (
      <div className="w-40">
        <Story />
      </div>
    ),
  ],
});

/** Keyboard: Enter and Space both press it. */
export const Keyboard = meta.story({
  tags: ['!autodocs'],
  args: { onClick: fn() },
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.tab();
    await expect(canvas.getByRole('button')).toHaveFocus();
    await userEvent.keyboard('{Enter} ');
    await expect(args.onClick).toHaveBeenCalledTimes(2);
  },
});
