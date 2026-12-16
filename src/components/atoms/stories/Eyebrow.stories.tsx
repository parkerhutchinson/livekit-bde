import { launch } from '@/content/launch';

import preview from '../../../../.storybook/preview';
import { Eyebrow } from '../Eyebrow';

const meta = preview.meta({ component: Eyebrow, args: { children: launch.eyebrow } });

export const Default = meta.story();

/** Uses a darker orange here, because the usual accent is too pale for small text. */
export const Light = meta.story({ globals: { theme: 'light' } });
