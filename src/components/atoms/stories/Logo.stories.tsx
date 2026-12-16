import preview from '../../../../.storybook/preview';
import { Logo } from '../Logo';

const meta = preview.meta({
  component: Logo,
  args: { size: 28, variant: 'mark' },
  argTypes: { size: { control: { type: 'range', min: 16, max: 240, step: 4 } } },
});

/** On its own the mark is named "DeadKit" for screen readers. */
export const Mark = meta.story();

export const Lockup = meta.story({ args: { variant: 'lockup' } });

export const NavIcon = meta.story({ args: { size: 16 } });

export const HeroSize = meta.story({ args: { size: 240 } });

export const LockupLight = meta.story({ args: { variant: 'lockup' }, globals: { theme: 'light' } });
