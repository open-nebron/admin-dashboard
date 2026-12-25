import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Nebron Status',
  description: 'Live status, uptime, and latency for Nebron services.',
};

export default function StatusLayout({ children }: { children: React.ReactNode }) {
  return children;
}
