import { navigation } from '@/content/navigation';

import preview from '../../../../.storybook/preview';
import { NavLink } from '../NavLink';

const meta = preview.meta({
  component: NavLink,
  // Hide the many props inherited from Next's `Link`.
  parameters: { controls: { include: ['href', 'children'] } },
  argTypes: { href: { control: 'text' } },
  args: { href: navigation[0].href, children: navigation[0].label },
});

export const Default = meta.story();

export const Light = meta.story({ globals: { theme: 'light' } });
