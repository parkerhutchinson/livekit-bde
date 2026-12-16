import { defineMain } from '@storybook/nextjs-vite/node';
import tailwindcss from '@tailwindcss/vite';

const layers = ['atoms', 'molecules', 'organisms'];

export default defineMain({
  // `titlePrefix` mirrors the atomic folders in the sidebar, so stories need no `title`.
  stories: layers.map((layer) => ({
    directory: `../src/components/${layer}/stories`,
    files: '*.stories.tsx',
    titlePrefix: layer,
  })),
  addons: ['@storybook/addon-docs', '@storybook/addon-a11y', '@storybook/addon-vitest'],
  framework: '@storybook/nextjs-vite',
  staticDirs: ['../public'],
  // The app compiles Tailwind through Turbopack; Storybook runs on Vite.
  viteFinal: (config) => ({ ...config, plugins: [...(config.plugins ?? []), tailwindcss()] }),
});
