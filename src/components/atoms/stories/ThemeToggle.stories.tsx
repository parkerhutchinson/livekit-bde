import { expect } from 'storybook/test';

import preview from '../../../../.storybook/preview';
import { ThemeToggle } from '../ThemeToggle';

const meta = preview.meta({ component: ThemeToggle });

export const Default = meta.story();

/** Keyboard: Enter switches the page theme, and the label follows. */
export const Keyboard = meta.story({
  tags: ['!autodocs'],
  play: async ({ canvas, userEvent }) => {
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('button')).toHaveTextContent('Theme: light');
    await expect(document.documentElement).toHaveAttribute('data-dk-theme', 'light');
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('button')).toHaveTextContent('Theme: dark');
  },
});
