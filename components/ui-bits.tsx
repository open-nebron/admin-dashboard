'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';

export function formatNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function Avatar({ src, name, size = 'sm' }: { src?: string | null; name: string; size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'h-10 w-10 text-xs' : size === 'md' ? 'h-8 w-8 text-[11px]' : 'h-6 w-6 text-[10px]';
  if (src) {
    return <img src={src} alt={name} className={`${cls} rounded-full object-cover border border-zinc-800 shrink-0`} />;
  }
  return (
    <div className={`${cls} rounded-full bg-zinc-800 border border-zinc-700/60 flex items-center justify-center font-medium text-zinc-300 shrink-0`}>
      {(name || '?').slice(0, 2).toUpperCase()}
    </div>
  );
}

export function MetricCard({
  label,
  value,
  sub,
}: {
  label: string;
  value: string | number;
  sub?: string;
}) {
  return (
    <div className="rounded-lg border border-zinc-800/80 bg-[#101013] px-4 py-3.5">
      <p className="text-[11px] font-medium text-zinc-500">{label}</p>
      <p className="mt-1 text-xl font-semibold tracking-tight tabular-nums text-white">{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-zinc-500">{sub}</p>}
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-zinc-800/70">
      <div>
        <h2 className="text-base font-semibold tracking-tight text-white">{title}</h2>
        {description && <p className="text-xs text-zinc-500 mt-0.5">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function PageLoading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="py-20 flex items-center justify-center gap-2 text-xs text-zinc-500">
      <Loader2 className="h-3.5 w-3.5 animate-spin" /> {label}
    </div>
  );
}
