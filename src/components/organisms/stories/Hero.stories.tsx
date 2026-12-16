import { launch } from '@/content/launch';

import preview from '../../../../.storybook/preview';
import { Hero } from '../Hero';

const meta = preview.meta({
  component: Hero,
  args: {
    eyebrow: launch.eyebrow,
    headline: launch.headline,
    subhead: launch.subhead,
    primaryCta: launch.primaryCta,
    secondaryCta: launch.secondaryCta,
  },
  parameters: { layout: 'fullscreen' },
});

export const Default = meta.story();

export const OneAction = meta.story({ args: { secondaryCta: undefined } });

export const LongHeadline = meta.story({
  args: { headline: 'Realtime voice for everyone who ever lived, and a few who never quite left' },
});

export const Light = meta.story({ globals: { theme: 'light' } });
