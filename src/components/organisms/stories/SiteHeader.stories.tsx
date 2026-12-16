import { navigation } from '@/content/navigation';

import preview from '../../../../.storybook/preview';
import { SiteHeader } from '../SiteHeader';

const meta = preview.meta({
  component: SiteHeader,
  args: { links: navigation },
  parameters: { layout: 'fullscreen' },
});

export const Default = meta.story();

export const SeveralLinks = meta.story({
  args: {
    links: [
      { label: 'Docs', href: '/docs' },
      { label: 'Pricing', href: '/pricing' },
      ...navigation,
    ],
  },
});

export const Light = meta.story({ globals: { theme: 'light' } });
