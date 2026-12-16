import { launch } from '@/content/launch';

import preview from '../../../../.storybook/preview';
import { CtaGroup } from '../CtaGroup';

const meta = preview.meta({
  component: CtaGroup,
  args: { primary: launch.primaryCta, secondary: launch.secondaryCta },
});

export const Default = meta.story();

export const PrimaryOnly = meta.story({ args: { secondary: undefined } });

export const Light = meta.story({ globals: { theme: 'light' } });
