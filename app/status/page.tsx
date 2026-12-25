'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw, ArrowUpRight } from 'lucide-react';
import { ADMIN_API_URL, WEB_URL } from '@/lib/admin-api';

type StatusRange = '1h' | '6h' | '24h' | '7d' | '30d' | '90d' | '365d' | 'all';

const RANGE_OPTIONS: Array<{ id: StatusRange; label: string }> = [
  { id: '1h', label: '1h' },
  { id: '6h', label: '6h' },
  { id: '24h', label: '24h' },
  { id: '7d', label: '7d' },
  { id: '30d', label: '30d' },
  { id: '90d', label: '90d' },
  { id: '365d', label: '365d' },
  { id: 'all', label: 'All' },
];

interface HeartbeatPoint {
  status: 'up' | 'down';
  time: string;
  ping: number;
}

interface MonitorStatus {
  id: number;
  name: string;
  status: 'up' | 'down' | 'pending';
  uptime24h: number;
  samples?: number;
  currentPing: number;
  avgPing: number;
  peakPing: number;
  heartbeats: HeartbeatPoint[];
}

interface StatusPayload {
  range?: StatusRange;
  title: string;
  description: string;
  icon: string;
  overallStatus: 'operational' | 'degraded' | 'outage';
  overallUptime: number;
  totalMonitors: number;
  upMonitors: number;
  avgLatency: number;
  updatedAt: string;
  groups: Array<{
    id: number;
    name: string;
    monitors: MonitorStatus[];
  }>;
}

function formatBeatTime(raw: string, range: StatusRange = '1h'): string {
  const iso = raw.includes('T') ? raw : `${raw.replace(' ', 'T')}Z`;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return raw;
  if (range === '1h' || range === '6h' || range === '24h') {
    return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  if (range === '7d' || range === '30d' || range === '90d') {
    return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

function pingTextClass(ping: number, status: MonitorStatus['status']): string {
  if (status === 'down' || ping > 1000) return 'text-rose-400';
  if (ping >= 500) return 'text-amber-400';
  if (status === 'pending') return 'text-zinc-500';
  return 'text-zinc-100';
}

function barColorClass(b: HeartbeatPoint): string {
  if (b.status === 'down' || b.ping > 1000) return 'bg-rose-500 hover:bg-rose-400';
  if (b.ping >= 500) return 'bg-amber-400 hover:bg-amber-300';
  return 'bg-emerald-500/90 hover:bg-emerald-400';
}

function ServiceRow({ m, range }: { m: MonitorStatus; range: StatusRange }) {
  const [hovered, setHovered] = useState<HeartbeatPoint | null>(null);
  const beats = m.heartbeats.slice(-48);
  const maxPing = Math.max(25, ...beats.map((b) => b.ping || 0));
  const padCount = Math.max(0, 48 - beats.length);

  const dotClass =
    m.status === 'up'
      ? 'bg-emerald-500'
      : m.status === 'down'
      ? 'bg-rose-500'
      : 'bg-zinc-600';

  return (
    <div className="px-4 py-3.5 transition-colors hover:bg-zinc-900/40">
      <div className="flex items-baseline justify-between gap-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`h-2 w-2 rounded-full shrink-0 ${dotClass}`} aria-hidden="true" />
          <span className="text-[13px] font-medium text-zinc-100 truncate">{m.name}</span>
          {m.status === 'down' && (
            <span className="text-[11px] font-medium text-rose-400 shrink-0">Down</span>
          )}
          {m.status === 'pending' && (
            <span className="text-[11px] font-medium text-zinc-500 shrink-0">Pending</span>
          )}
        </div>

        <div className="flex items-baseline gap-3 shrink-0 font-mono text-xs tabular-nums">
          <span className="text-zinc-500 hidden sm:inline">{m.uptime24h.toFixed(2)}%</span>
          <span className={`font-medium ${pingTextClass(m.currentPing, m.status)}`}>
            {m.status === 'pending' ? '—' : `${m.currentPing}ms`}
          </span>
        </div>
      </div>

      {/* Latency bar track */}
      <div
        className="mt-2.5 flex items-end gap-[2px] h-8"
        onMouseLeave={() => setHovered(null)}
      >
        {Array.from({ length: padCount }).map((_, i) => (
          <div key={`pad-${i}`} className="flex-1 h-[3px] rounded-[1px] bg-zinc-800/70" />
        ))}
        {beats.map((b, i) => {
          const pct =
            b.status === 'down'
              ? 100
              : Math.max(16, Math.round(((b.ping || 1) / maxPing) * 100));
          return (
            <button
              key={`${b.time}-${i}`}
              type="button"
              onMouseEnter={() => setHovered(b)}
              onFocus={() => setHovered(b)}
              aria-label={`${m.name} at ${formatBeatTime(b.time, range)}: ${b.ping}ms (${b.status})`}
              className={`flex-1 rounded-[1px] transition-opacity duration-150 cursor-pointer focus:outline-none focus:ring-1 focus:ring-zinc-400 ${barColorClass(b)}`}
              style={{ height: `${pct}%` }}
            />
          );
        })}
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] font-mono text-zinc-500 tabular-nums">
        {hovered ? (
          <span className="text-zinc-200 truncate">
            {formatBeatTime(hovered.time, range)} · {hovered.ping}ms · {hovered.status}
          </span>
        ) : (
          <span className="truncate">
            {beats[0] ? formatBeatTime(beats[0].time, range) : '—'}
          </span>
        )}
        <span className="shrink-0">
          {hovered
            ? `max ${maxPing}ms`
            : `avg ${m.avgPing}ms · peak ${m.peakPing}ms`}
        </span>
      </div>
    </div>
  );
}

export default function PublicStatusPage() {
  const [range, setRange] = useState<StatusRange>('1h');
  const [data, setData] = useState<StatusPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (isRefresh = false, targetRange: StatusRange = range) => {
      if (isRefresh) setRefreshing(true);
      try {
        const res = await fetch(`${ADMIN_API_URL}/public/status?range=${targetRange}`, {
          cache: 'no-store',
        });
        if (res.ok) {
          setData(await res.json());
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [range]
  );

  useEffect(() => {
    void load(true, range);
    const t = setInterval(() => void load(false, range), 15000);
    return () => clearInterval(t);
  }, [load, range]);

  const statusHeadline =
    loading
      ? 'Checking services'
      : data?.overallStatus === 'outage'
      ? 'Service outage'
      : data?.overallStatus === 'degraded'
      ? 'Partial degradation'
      : 'All systems operational';

  const statusDot =
    loading
      ? 'bg-zinc-600'
      : data?.overallStatus === 'outage'
      ? 'bg-rose-500'
      : data?.overallStatus === 'degraded'
      ? 'bg-amber-400'
      : 'bg-emerald-500';

  const updatedTime = data?.updatedAt
    ? new Date(data.updatedAt).toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100">
      <div className="mx-auto max-w-3xl px-5 py-8 sm:py-12">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-4 pb-6 border-b border-zinc-800/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={data?.icon || 'https://app.nebron.live/logo-icon.jpg'}
              alt="Nebron"
              className="h-6 w-6 rounded object-cover border border-zinc-800 shrink-0"
            />
            <span className="text-sm font-semibold text-white tracking-tight">Nebron</span>
            <span className="text-zinc-700 text-sm">/</span>
            <span className="text-sm text-zinc-400">Status</span>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => void load(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-zinc-100 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <a
              href={WEB_URL}
              className="inline-flex items-center gap-1 text-zinc-300 hover:text-white transition-colors"
            >
              <span>app.nebron.live</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500" />
            </a>
          </div>
        </header>

        {/* Status headline */}
        <section className="py-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${statusDot}`} aria-hidden="true" />
              <h1 className="text-2xl font-semibold tracking-tight text-white">
                {statusHeadline}
              </h1>
            </div>
            <p className="text-sm text-zinc-400 pl-5">
              {data
                ? `${data.upMonitors} of ${data.totalMonitors} services responding${updatedTime ? ` · updated ${updatedTime}` : ''}`
                : 'Loading live checks.'}
            </p>
          </div>

          {data && (
            <div className="flex items-baseline gap-6 pl-5 sm:pl-0 font-mono tabular-nums">
              <div>
                <div className="text-[11px] font-sans text-zinc-500">Uptime</div>
                <div className="text-lg font-medium text-emerald-400">
                  {data.overallUptime.toFixed(2)}%
                </div>
              </div>
              <div>
                <div className="text-[11px] font-sans text-zinc-500">Avg latency</div>
                <div className={`text-lg font-medium ${pingTextClass(data.avgLatency, data.overallStatus === 'outage' ? 'down' : 'up')}`}>
                  {data.avgLatency}ms
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Range tabs + legend */}
        <div className="flex items-center justify-between gap-4 border-b border-zinc-800/80 flex-wrap">
          <nav className="flex items-center gap-0.5 -mb-px overflow-x-auto" aria-label="Time range">
            {RANGE_OPTIONS.map((opt) => {
              const active = range === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`px-2.5 py-2.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'border-white text-white'
                      : 'border-transparent text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </nav>

          <div className="hidden sm:flex items-center gap-3.5 text-[11px] font-mono text-zinc-500 pb-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[1px] bg-emerald-500/90" />
              &lt;500ms
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[1px] bg-amber-400" />
              500–1000ms
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[1px] bg-rose-500" />
              &gt;1s / down
            </span>
          </div>
        </div>

        {/* Service groups */}
        <main className="py-6 space-y-8">
          {!data && loading && (
            <div className="border border-zinc-800/80 rounded-md divide-y divide-zinc-800/70">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="px-4 py-4 space-y-3 animate-pulse">
                  <div className="h-3.5 w-32 bg-zinc-800 rounded" />
                  <div className="h-8 w-full bg-zinc-900 rounded" />
                </div>
              ))}
            </div>
          )}

          {data?.groups.map((group) => {
            const upCount = group.monitors.filter((m) => m.status === 'up').length;
            return (
              <section key={group.id} className="space-y-2.5">
                <div className="flex items-baseline justify-between px-0.5">
                  <h2 className="text-xs font-medium text-zinc-400">{group.name}</h2>
                  <span className="text-[11px] font-mono text-zinc-500 tabular-nums">
                    {upCount}/{group.monitors.length}
                  </span>
                </div>

                <div className="rounded-md border border-zinc-800/80 divide-y divide-zinc-800/70 overflow-hidden bg-[#0b0b0e]">
                  {group.monitors.map((m) => (
                    <ServiceRow key={m.id} m={m} range={range} />
                  ))}
                </div>
              </section>
            );
          })}

          {/* Mobile legend */}
          <div className="flex sm:hidden items-center gap-4 text-[11px] font-mono text-zinc-500 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[1px] bg-emerald-500/90" />
              &lt;500ms
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[1px] bg-amber-400" />
              500–1000ms
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-[1px] bg-rose-500" />
              &gt;1s / down
            </span>
          </div>
        </main>

        {/* Footer */}
        <footer className="border-t border-zinc-800/80 pt-5 flex items-center justify-between text-xs text-zinc-500 gap-4 flex-wrap">
          <span>30s check interval · refreshes every 15s</span>
          <a href={WEB_URL} className="hover:text-zinc-300 transition-colors">
            Nebron
          </a>
        </footer>
      </div>
    </div>
  );
}
