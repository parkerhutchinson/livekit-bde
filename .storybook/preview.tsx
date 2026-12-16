import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import { definePreview } from '@storybook/nextjs-vite';
import { useLayoutEffect, type ReactNode } from 'react';

import { fontVariables } from '../src/app/fonts';
import '../src/app/globals.css';

/**
 * Sets the theme on `<html>`, as the app does, so `useTheme` works in stories too. A docs
 * page shows several stories at once, so there each one carries its own theme instead.
 */
function ThemedStory({
  theme,
  isDocs,
  className,
  children,
}: {
  theme: string;
  isDocs: boolean;
  className: string;
  children: ReactNode;
}) {
  useLayoutEffect(() => {
    if (!isDocs) document.documentElement.dataset.dkTheme = theme;
  }, [theme, isDocs]);

  return (
    <div
      data-dk-theme={isDocs ? theme : undefined}
      className={`${fontVariables} bg-bg1 font-sans text-fg1 antialiased ${className}`}
    >
      {children}
    </div>
  );
}

export default definePreview({
  addons: [addonA11y(), addonDocs()],
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
    a11y: { test: 'error' },
    // The theme toolbar sets the background, so a second control would only conflict.
    backgrounds: { disable: true },
    options: { storySort: { order: ['atoms', 'molecules', 'organisms'] } },
  },
  globalTypes: {
    theme: {
      description: 'DeadKit theme',
      toolbar: {
        title: 'Theme',
        icon: 'mirror',
        items: [
          { value: 'dark', title: 'Dark' },
          { value: 'light', title: 'Light' },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { theme: 'dark' },
  decorators: [
    (Story, { globals, parameters, viewMode }) => (
      <ThemedStory
        theme={globals.theme}
        isDocs={viewMode === 'docs'}
        className={parameters.layout === 'fullscreen' ? '' : 'p-6'}
      >
        <Story />
      </ThemedStory>
    ),
  ],
});
