import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/bricolage-grotesque/wdth.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Customer groups from sales data',
  description: 'Sorts customers into groups by how recently, how often and how much they buy.',
};
export const viewport: Viewport = { themeColor: '#27162f' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
