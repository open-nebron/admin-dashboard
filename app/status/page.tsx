'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Activity, CheckCircle2, AlertTriangle, XCircle, RefreshCw, ExternalLink, Clock } from 'lucide-react';
import { ADMIN_API_URL, WEB_URL } from '@/lib/admin-api';

type StatusRange = '1h' | '6h' | '24h' | '7d' | '30d' | '90d' | '365d' | 'all';

const RANGE_OPTIONS: Array<{ id: StatusRange; label: string; uptimeLabel: string }> = [
  { id: '1h', label: '1H', uptimeLabel: '1h uptime' },
  { id: '6h', label: '6H', uptimeLabel: '6h uptime' },
  { id: '24h', label: '24H', uptimeLabel: '24h uptime' },
  { id: '7d', label: '7D', uptimeLabel: '7d uptime' },
  { id: '30d', label: '30D', uptimeLabel: '30d uptime' },
  { id: '90d', label: '90D', uptimeLabel: '90d uptime' },
  { id: '365d', label: '365D', uptimeLabel: '365d uptime' },
  { id: 'all', label: 'All Time', uptimeLabel: 'All-time uptime' },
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

function ServiceCard({ m, range, uptimeLabel }: { m: MonitorStatus; range: StatusRange; uptimeLabel: string }) {
  const [hovered, setHovered] = useState<HeartbeatPoint | null>(null);
  const beats = m.heartbeats.slice(-48);
  const maxPing = Math.max(25, ...beats.map((b) => b.ping || 0));

  const badgeClass =
    m.status === 'up'
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : m.status === 'down'
      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
      : 'bg-zinc-800 text-zinc-400 border-zinc-700';

  const statusText =
    m.status === 'up' ? 'Operational' : m.status === 'down' ? 'Down' : 'Pending';

  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4 sm:p-5 space-y-3 hover:border-zinc-700/80 transition-colors">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h3 className="text-sm font-semibold text-white">{m.name}</h3>
            <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${badgeClass}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${m.status === 'up' ? 'bg-emerald-400' : m.status === 'down' ? 'bg-rose-400' : 'bg-zinc-400'}`} />
              {statusText}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500 font-mono">
            {hovered ? (
              <span className="text-zinc-200">
                {formatBeatTime(hovered.time, range)} · {hovered.ping}ms · {hovered.status.toUpperCase()}
              </span>
            ) : (
              <>
                <span className="text-emerald-400 font-semibold">{m.uptime24h.toFixed(2)}%</span> {uptimeLabel} ·{' '}
                <span className="text-zinc-200">{m.currentPing}ms</span> now · avg {m.avgPing}ms · peak {m.peakPing}ms
              </>
            )}
          </p>
        </div>

        <div className="text-right font-mono">
          <span className="text-lg font-bold text-white">{m.currentPing}</span>
          <span className="text-[11px] text-zinc-500 ml-0.5">ms</span>
        </div>
      </div>

      {/* Dynamic height-scaled latency bars */}
      <div
        className="flex items-end gap-[3px] h-14 pt-2 border-t border-zinc-800/60"
        onMouseLeave={() => setHovered(null)}
      >
        {Array.from({ length: Math.max(0, 48 - beats.length) }).map((_, i) => (
          <div key={`pad-${i}`} className="flex-1 h-1 rounded-sm bg-zinc-800/40" />
        ))}
        {beats.map((b, i) => {
          const pct = b.status === 'down' ? 100 : Math.max(12, Math.round(((b.ping || 1) / maxPing) * 100));
          const color =
            b.status === 'down' || b.ping > 1000
              ? 'bg-rose-500 hover:bg-rose-400'
              : b.ping >= 500
              ? 'bg-amber-400 hover:bg-amber-300'
              : 'bg-emerald-400 hover:bg-emerald-300';
          return (
            <button
              key={`${b.time}-${i}`}
              type="button"
              onMouseEnter={() => setHovered(b)}
              onFocus={() => setHovered(b)}
              aria-label={`${m.name} at ${formatBeatTime(b.time, range)}: ${b.ping}ms`}
              className={`flex-1 rounded-t-sm transition-all duration-300 cursor-pointer ${color}`}
              style={{ height: `${pct}%` }}
            />
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[10px] text-zinc-600 font-mono">
        <span>{beats[0] ? formatBeatTime(beats[0].time, range) : 'Older'}</span>
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />&lt;500ms</span>
          <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-amber-400" />500–1000ms</span>
          <span className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-rose-500" />&gt;1s</span>
        </span>
        <span>{beats[beats.length - 1] ? formatBeatTime(beats[beats.length - 1].time, range) : 'Now'}</span>
      </div>
    </div>
  );
}

export default function PublicStatusPage() {
  const [range, setRange] = useState<StatusRange>('1h');
  const [data, setData] = useState<StatusPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const activeRangeMeta = RANGE_OPTIONS.find((r) => r.id === range) || RANGE_OPTIONS[0];

  const load = useCallback(async (isRefresh = false, targetRange: StatusRange = range) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch(`${ADMIN_API_URL}/public/status?range=${targetRange}`, { cache: 'no-store' });
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [range]);

  useEffect(() => {
    void load(true, range);
    const t = setInterval(() => void load(false, range), 15000);
    return () => clearInterval(t);
  }, [load, range]);

  const bannerConfig =
    data?.overallStatus === 'outage'
      ? {
          cls: 'border-rose-500/30 bg-rose-500/10 text-rose-200',
          icon: <XCircle className="h-6 w-6 text-rose-400 shrink-0" />,
          label: 'Major Service Outage',
        }
      : data?.overallStatus === 'degraded'
      ? {
          cls: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
          icon: <AlertTriangle className="h-6 w-6 text-amber-400 shrink-0" />,
          label: 'Partial System Degradation',
        }
      : {
          cls: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
          icon: <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />,
          label: 'All Systems Operational',
        };

  return (
    <div className="min-h-screen bg-[#060608] text-zinc-100">
      <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12 space-y-8">
        {/* Header */}
        <header className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3.5">
            <img
              src={data?.icon || 'https://app.nebron.live/logo-icon.jpg'}
              alt="Nebron"
              className="h-11 w-11 rounded-xl object-cover border border-zinc-800"
            />
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                {data?.title || 'Nebron Status'}
              </h1>
              <p className="text-xs text-zinc-400">
                {data?.description || 'Live operational status, uptime & latency across all Nebron services.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void load(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-[#0c0c10] hover:bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} /> Refresh
            </button>
            <a
              href={WEB_URL}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors"
            >
              Open Nebron <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        {/* Overall Banner */}
        <div className={`rounded-2xl border p-5 flex items-center justify-between gap-4 flex-wrap ${bannerConfig.cls}`}>
          <div className="flex items-center gap-3.5">
            {bannerConfig.icon}
            <div>
              <h2 className="text-base font-bold">{loading ? 'Checking services…' : bannerConfig.label}</h2>
              <p className="text-xs opacity-80">
                {data
                  ? `${data.upMonitors} of ${data.totalMonitors} services operational · auto-updates every 15s`
                  : 'Fetching live heartbeats…'}
              </p>
            </div>
          </div>
          {data && (
            <div className="flex items-center gap-1.5 text-xs opacity-80 font-mono">
              <Clock className="h-3.5 w-3.5" />
              {new Date(data.updatedAt).toLocaleTimeString()}
            </div>
          )}
        </div>

        {/* Range Filters */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-zinc-800/80 bg-[#0c0c10] p-1">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  range === opt.id
                    ? 'bg-indigo-600 text-white'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <span className="text-[11px] text-zinc-500 font-mono">
            Showing {activeRangeMeta.label} window
          </span>
        </div>

        {/* Summary KPIs */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
              <p className="text-[11px] text-zinc-500">Overall Uptime ({activeRangeMeta.label})</p>
              <p className="text-2xl font-bold text-emerald-400 mt-1">{data.overallUptime.toFixed(2)}%</p>
            </div>
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
              <p className="text-[11px] text-zinc-500">Avg Latency</p>
              <p className="text-2xl font-bold text-white mt-1 font-mono">
                {data.avgLatency}<span className="text-xs text-zinc-500 ml-0.5">ms</span>
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
              <p className="text-[11px] text-zinc-500">Services Online</p>
              <p className="text-2xl font-bold text-white mt-1">
                {data.upMonitors}<span className="text-sm text-zinc-500">/{data.totalMonitors}</span>
              </p>
            </div>
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
              <p className="text-[11px] text-zinc-500">Check Interval</p>
              <p className="text-2xl font-bold text-indigo-400 mt-1 flex items-center gap-1.5">
                <Activity className="h-5 w-5" /> 30s
              </p>
            </div>
          </div>
        )}

        {/* Service Groups */}
        {data?.groups.map((group) => (
          <section key={group.id} className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">
                {group.name}
              </h3>
              <span className="text-[11px] text-zinc-500 font-mono">
                {group.monitors.filter((m) => m.status === 'up').length}/{group.monitors.length} online
              </span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {group.monitors.map((m) => (
                <ServiceCard key={m.id} m={m} range={range} uptimeLabel={activeRangeMeta.uptimeLabel} />
              ))}
            </div>
          </section>
        ))}

        {/* Footer */}
        <footer className="border-t border-zinc-800/80 pt-6 flex items-center justify-between text-xs text-zinc-500 flex-wrap gap-2">
          <span>Nebron Status &amp; Uptime · Powered by Nebron</span>
          <a href={WEB_URL} className="hover:text-zinc-300 transition-colors">
            app.nebron.live
          </a>
        </footer>
      </div>
    </div>
  );
}
