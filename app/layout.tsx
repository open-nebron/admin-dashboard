import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Nebron Admin — Platform Control & Analytics',
  description: 'Open-source admin console, moderation suite, and real-time analytics for Nebron.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#060608] text-zinc-100 min-h-screen">{children}</body>
    </html>
  );
}
