import { JetBrains_Mono, Public_Sans, Space_Grotesk } from 'next/font/google';

const sans = Public_Sans({
  variable: '--font-dk-sans',
  subsets: ['latin'],
});

const mono = JetBrains_Mono({
  variable: '--font-dk-mono',
  subsets: ['latin'],
});

const display = Space_Grotesk({
  variable: '--font-dk-display',
  subsets: ['latin'],
});

/** Classes that define the font variables. Shared by the root layout and Storybook. */
export const fontVariables = `${sans.variable} ${mono.variable} ${display.variable}`;
