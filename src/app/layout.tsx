import type { Metadata } from 'next';

import { fontVariables } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: 'DeadKit',
  description: 'Realtime infrastructure for the afterlife.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="en" data-dk-theme="dark" className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
