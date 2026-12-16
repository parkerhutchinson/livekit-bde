import { launch } from '@/content/launch';

import preview from '../../../../.storybook/preview';
import { Heading } from '../Heading';

const meta = preview.meta({
  component: Heading,
  args: { as: 'h2', children: launch.headline },
  argTypes: { as: { control: 'inline-radio', options: ['h1', 'h2', 'h3'] } },
});

export const Default = meta.story();

/** Set the size with a class, and keep the level that fits the page outline. */
export const Smaller = meta.story({ args: { className: 'text-4xl' } });

/** Lines are balanced, so there is never a single word left over. */
export const Wrapping = meta.story({
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
});
