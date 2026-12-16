import { launch } from '@/content/launch';

import preview from '../../../../.storybook/preview';
import { Text } from '../Text';

const meta = preview.meta({ component: Text, args: { children: launch.subhead } });

export const Default = meta.story();

export const Smaller = meta.story({ args: { className: 'text-base' } });

export const Light = meta.story({ globals: { theme: 'light' } });
