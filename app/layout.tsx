import './globals.css';
import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = { title: 'JNV West Champaran Alumni Meet' };
export const viewport: Viewport = { themeColor: '#0e1640' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&family=Mukta:wght@400;600&display=swap" />
      </head>
      <body>{children}</body>
    </html>
  );
}
