'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock,
  Globe,
  Laptop,
  Loader2,
  MessageSquare,
  Monitor,
  PhoneCall,
  Search,
  Server,
  Smartphone,
  Users,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  adminApi,
  type InsightUserRow,
  type InsightsResponse,
  type PlatformCategoryId,
} from '@/lib/admin-api';

const CAT_COLOR: Record<PlatformCategoryId, string> = {
  desktop_app: '#6366f1',
  desktop_web: '#0ea5e9',
  mobile_app: '#10b981',
  mobile_web: '#f59e0b',
  api_other: '#71717a',
};

const CAT_SHORT: Record<PlatformCategoryId, string> = {
  desktop_app: 'Desktop App',
  desktop_web: 'Desktop Web',
  mobile_app: 'Mobile App',
  mobile_web: 'Mobile Web',
  api_other: 'API / Other',
};

const CAT_BADGE: Record<PlatformCategoryId, string> = {
  desktop_app: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300',
  desktop_web: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
  mobile_app: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300',
  mobile_web: 'border-amber-500/30 bg-amber-500/10 text-amber-300',
  api_other: 'border-zinc-700 bg-zinc-800/70 text-zinc-400',
};

const CAT_ICON: Record<PlatformCategoryId, React.ComponentType<{ className?: string }>> = {
  desktop_app: Monitor,
  desktop_web: Laptop,
  mobile_app: Smartphone,
  mobile_web: Globe,
  api_other: Server,
};

const DAYS_LABEL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatRelative(iso?: string | null): string {
  if (!iso) return 'Never';
  const ms = Date.now() - new Date(iso).getTime();
  if (ms < 0) return 'Just now';
  const sec = Math.floor(ms / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const d = Math.floor(hr / 24);
  if (d < 30) return `${d}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function statusMeta(s: InsightUserRow['status']): { label: string; dot: string; text: string } {
  switch (s) {
    case 'online':
      return { label: 'Online', dot: 'bg-emerald-400 animate-pulse', text: 'text-emerald-300' };
    case 'active_1h':
      return { label: 'Active <1h', dot: 'bg-emerald-500/80', text: 'text-emerald-400' };
    case 'active_24h':
      return { label: 'Today', dot: 'bg-sky-400', text: 'text-sky-300' };
    case 'active_7d':
      return { label: 'This week', dot: 'bg-amber-400', text: 'text-amber-300' };
    case 'dormant':
      return { label: 'Inactive 7d+', dot: 'bg-zinc-600', text: 'text-zinc-400' };
    default:
      return { label: 'Never seen', dot: 'bg-zinc-700', text: 'text-zinc-500' };
  }
}

export function InsightsPanel({
  onOpenUser,
  notify,
}: {
  onOpenUser: (userId: string) => void;
  notify: (msg: string, tone?: 'ok' | 'err') => void;
}) {
  const [days, setDays] = useState<7 | 14 | 30 | 90>(14);
  const [shareMode, setShareMode] = useState<'primaryUsers' | 'reachUsers' | 'sessions'>('primaryUsers');
  const [chatMetric, setChatMetric] = useState<'messages' | 'calls' | 'stickiness'>('messages');
  const [data, setData] = useState<InsightsResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const [userSearch, setUserSearch] = useState('');
  const [presenceFilter, setPresenceFilter] = useState<'all' | InsightUserRow['status']>('all');
  const [platformFilter, setPlatformFilter] = useState<'all' | PlatformCategoryId>('all');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await adminApi.getInsights(days));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load chat & device insights', 'err');
    } finally {
      setLoading(false);
    }
  }, [days, notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const bucket = data?.platformShare[shareMode];

  const heatMax = useMemo(() => {
    if (!data) return 1;
    let m = 1;
    for (const row of data.activityHeatmap) {
      for (const v of row) if (v > m) m = v;
    }
    return m;
  }, [data]);

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = userSearch.trim().toLowerCase();
    return data.users.filter((u) => {
      if (presenceFilter !== 'all' && u.status !== presenceFilter) return false;
      if (platformFilter !== 'all' && !u.deviceCategories.includes(platformFilter) && u.primaryCategory !== platformFilter) {
        return false;
      }
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        (u.name || '').toLowerCase().includes(q) ||
        (u.primaryOs || '').toLowerCase().includes(q) ||
        (u.primaryBrowser || '').toLowerCase().includes(q)
      );
    });
  }, [data, userSearch, presenceFilter, platformFilter]);

  if (loading && !data) {
    return (
      <div className="py-20 flex items-center justify-center gap-2 text-xs text-zinc-400">
        <Loader2 className="h-4 w-4 animate-spin" /> Analyzing chat volume, device share & user activity…
      </div>
    );
  }

  if (!data || !bucket) return null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white">Chat Activity, Device Share & Live Presence</h3>
          <p className="text-[11px] text-zinc-500">
            Real-time telemetry from `platform_daily_stats`, Redis & `auth.sessions.lastActiveAt`
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-zinc-800 bg-[#0c0c10] p-1 gap-1">
          {([7, 14, 30, 90] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                days === d ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {/* Top KPI Row */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span>Msgs Today</span>
            <MessageSquare className="h-3.5 w-3.5 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-1.5">{data.chat.summary.todayMessages.toLocaleString()}</p>
          <p className="text-[10px] text-zinc-500">avg {data.chat.summary.avgDailyMessages}/day</p>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span>Total ({days}d)</span>
            <Activity className="h-3.5 w-3.5 text-sky-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-1.5">{data.chat.summary.totalMessages.toLocaleString()}</p>
          <p className="text-[10px] text-zinc-500">
            {data.chat.summary.peakDay ? `peak ${data.chat.summary.peakDay.messages} (${data.chat.summary.peakDay.date.slice(5)})` : '—'}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span>Stickiness</span>
            <Users className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400 mt-1.5">{data.chat.summary.avgStickinessPct}%</p>
          <p className="text-[10px] text-zinc-500">
            DAU {data.chat.summary.latestDau} / MAU {data.chat.summary.latestMau}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span>Online (5m)</span>
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <p className="text-2xl font-bold text-white mt-1.5">{data.presence.online5m}</p>
          <p className="text-[10px] text-zinc-500">
            {data.presence.online5m + data.presence.active1h} active &lt;1h
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span>Multi-Device</span>
            <Laptop className="h-3.5 w-3.5 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-1.5">{data.multiDevice.multiDevicePct}%</p>
          <p className="text-[10px] text-zinc-500">
            {data.multiDevice.multiDeviceUsers} cross-platform users
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span>Call Time</span>
            <PhoneCall className="h-3.5 w-3.5 text-rose-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-1.5">{data.chat.summary.totalCallMinutes}m</p>
          <p className="text-[10px] text-zinc-500">{data.chat.summary.totalCalls} calls ({days}d)</p>
        </div>
      </div>

      {/* Chat & Engagement Graph */}
      <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-white">Chat & Activity Graph</h4>
            <p className="text-[11px] text-zinc-500">Daily message volume, calls, and DAU/WAU/MAU stickiness</p>
          </div>
          <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 gap-1">
            {([
              ['messages', 'Messages & Intensity'],
              ['calls', 'Calls & Active Convos'],
              ['stickiness', 'DAU / WAU / MAU'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setChatMetric(id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                  chatMetric === id ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chatMetric === 'messages' ? (
              <ComposedChart data={data.chat.series}>
                <defs>
                  <linearGradient id="msgFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f1f26" />
                <XAxis dataKey="label" stroke="#71717a" fontSize={11} />
                <YAxis yAxisId="left" stroke="#71717a" fontSize={11} allowDecimals={false} />
                <YAxis yAxisId="right" orientation="right" stroke="#10b981" fontSize={11} />
                <Tooltip contentStyle={{ background: '#111116', border: '1px solid #27272a', borderRadius: 10, fontSize: 12 }} />
                <Area yAxisId="left" type="monotone" dataKey="messagesSent" name="Messages Sent" stroke="#6366f1" fill="url(#msgFill)" strokeWidth={2} />
                <Line yAxisId="right" type="monotone" dataKey="msgsPerDau" name="Msgs / Active User" stroke="#10b981" strokeWidth={2} dot={{ r: 2 }} />
              </ComposedChart>
            ) : chatMetric === 'calls' ? (
              <ComposedChart data={data.chat.series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f1f26" />
                <XAxis dataKey="label" stroke="#71717a" fontSize={11} />
                <YAxis stroke="#71717a" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ background: '#111116', border: '1px solid #27272a', borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="conversationsActive" name="Active Convos" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="callsMade" name="Calls Made" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="callMinutes" name="Call Minutes" stroke="#f43f5e" strokeWidth={2} dot={{ r: 2 }} />
              </ComposedChart>
            ) : (
              <AreaChart data={data.chat.series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f1f26" />
                <XAxis dataKey="label" stroke="#71717a" fontSize={11} />
                <YAxis stroke="#71717a" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ background: '#111116', border: '1px solid #27272a', borderRadius: 10, fontSize: 12 }} />
                <Area type="monotone" dataKey="mau" name="MAU" stroke="#6366f1" fill="#6366f1" fillOpacity={0.12} strokeWidth={2} />
                <Area type="monotone" dataKey="wau" name="WAU" stroke="#0ea5e9" fill="#0ea5e9" fillOpacity={0.18} strokeWidth={2} />
                <Area type="monotone" dataKey="dau" name="DAU" stroke="#10b981" fill="#10b981" fillOpacity={0.28} strokeWidth={2} />
              </AreaChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Platform & OS Share Percentage */}
      <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-semibold text-white">Platform & OS Share Percentage</h4>
            <p className="text-[11px] text-zinc-500">
              {shareMode === 'primaryUsers'
                ? `Primary (most recent) device per user · ${bucket.total} users (sums to 100%)`
                : shareMode === 'reachUsers'
                  ? `Cross-platform reach per user · % of ${bucket.total} users using each platform (can exceed 100%)`
                  : `Raw session distribution · ${bucket.total.toLocaleString()} sessions`}
            </p>
          </div>
          <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 gap-1">
            {([
              ['primaryUsers', 'Primary User'],
              ['reachUsers', 'All Devices / User'],
              ['sessions', 'Raw Sessions'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setShareMode(id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${
                  shareMode === id ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Stacked percentage bar */}
        {shareMode !== 'reachUsers' && (
          <div className="h-4 w-full rounded-full overflow-hidden flex bg-zinc-900 border border-zinc-800">
            {bucket.categories.map((cat) => (
              <div
                key={cat.id}
                style={{ width: `${Math.max(cat.pct, 0.5)}%`, backgroundColor: CAT_COLOR[cat.id] }}
                title={`${cat.label}: ${cat.pct}% (${cat.count})`}
                className="h-full transition-all duration-300"
              />
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
          {/* Donut Chart */}
          <div className="h-60 w-full flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={bucket.categories}
                  dataKey="count"
                  nameKey="label"
                  innerRadius={56}
                  outerRadius={88}
                  paddingAngle={2}
                >
                  {bucket.categories.map((cat) => (
                    <Cell key={cat.id} fill={CAT_COLOR[cat.id]} stroke="none" />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [`${value} (${bucket.total > 0 ? ((value / bucket.total) * 100).toFixed(1) : 0}%)`, name]}
                  contentStyle={{ background: '#111116', border: '1px solid #27272a', borderRadius: 10, fontSize: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          {/* Nested Category -> OS Breakdown Cards */}
          <div className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {bucket.categories.map((cat) => {
              const Icon = CAT_ICON[cat.id];
              return (
                <div
                  key={cat.id}
                  className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3.5 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-7 w-7 rounded-lg flex items-center justify-center"
                        style={{ backgroundColor: `${CAT_COLOR[cat.id]}22`, color: CAT_COLOR[cat.id] }}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-white">{cat.label}</p>
                        <p className="text-[10px] text-zinc-500">
                          {cat.count} {shareMode === 'sessions' ? 'sessions' : 'users'}
                        </p>
                      </div>
                    </div>
                    <span className="text-lg font-bold font-mono text-white">{cat.pct}%</span>
                  </div>

                  {/* Nested OS Breakdown */}
                  <div className="space-y-1.5 pt-2 border-t border-zinc-800/70">
                    {cat.children.map((ch) => (
                      <div key={ch.os} className="space-y-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-zinc-300">{ch.os}</span>
                          <span className="font-mono text-zinc-200">
                            {ch.pctOfTotal}%{' '}
                            <span className="text-zinc-500">({ch.pctOfCategory}% of {cat.label.split(' ')[1] || 'cat'} · {ch.count})</span>
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(4, ch.pctOfCategory)}%`,
                              backgroundColor: CAT_COLOR[cat.id],
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Browsers + Desktop App Versions + Multi-Device Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
          <h4 className="text-xs font-semibold text-white">Browser & Runtime Share (Sessions)</h4>
          <div className="space-y-2">
            {data.browsers.map((b) => (
              <div key={b.name} className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-zinc-300">{b.name}</span>
                  <span className="font-mono text-zinc-200">
                    {b.pct}% <span className="text-zinc-500">({b.count})</span>
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                  <div className="h-full rounded-full bg-sky-500" style={{ width: `${Math.max(3, b.pct)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
          <h4 className="text-xs font-semibold text-white">Desktop App Version Adoption</h4>
          {data.desktopVersions.length === 0 ? (
            <p className="text-xs text-zinc-500">No versioned desktop app sessions yet.</p>
          ) : (
            <div className="space-y-2">
              {data.desktopVersions.map((v) => (
                <div key={v.version} className="flex items-center justify-between rounded-xl bg-zinc-900/60 px-3 py-2 text-xs">
                  <span className="font-mono text-indigo-300">v{v.version}</span>
                  <span className="font-mono text-white">
                    {v.pct}% <span className="text-zinc-500">({v.users} users)</span>
                  </span>
                </div>
              ))}
            </div>
          )}
          <div className="pt-2 border-t border-zinc-800/70">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
              Cross-Platform Count / User
            </p>
            <div className="flex flex-wrap gap-1.5">
              {data.multiDevice.distribution.map((d) => (
                <span key={d.devices} className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-300">
                  {d.devices} plat: <strong className="text-white">{d.users}</strong>
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
          <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-emerald-400" /> Peak Active Hours (UTC)
          </h4>
          <div className="space-y-2">
            {data.peakHours.map((p, idx) => (
              <div key={p.hour} className="flex items-center justify-between rounded-xl bg-zinc-900/60 px-3 py-2 text-xs">
                <span className="text-zinc-200">
                  <span className="font-mono text-zinc-500 mr-2">#{idx + 1}</span>
                  {p.label}
                </span>
                <span className="font-mono text-emerald-400">{p.count} sessions</span>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-zinc-800/70 grid grid-cols-3 gap-2 text-center text-[11px]">
            <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 py-2">
              <p className="font-bold text-emerald-300">{data.presence.online5m + data.presence.active1h}</p>
              <p className="text-[10px] text-zinc-400">&lt;1h</p>
            </div>
            <div className="rounded-lg bg-sky-500/10 border border-sky-500/20 py-2">
              <p className="font-bold text-sky-300">{data.presence.active24h}</p>
              <p className="text-[10px] text-zinc-400">24h</p>
            </div>
            <div className="rounded-lg bg-zinc-900 border border-zinc-800 py-2">
              <p className="font-bold text-zinc-300">{data.presence.dormant + data.presence.neverSeen}</p>
              <p className="text-[10px] text-zinc-500">7d+ / never</p>
            </div>
          </div>
        </div>
      </div>

      {/* 7x24 Activity Heatmap */}
      <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3 overflow-x-auto">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-xs font-semibold text-white">7×24 Session Activity Heatmap (UTC · last {days}d)</h4>
          <span className="text-[10px] text-zinc-500 font-mono">max {heatMax} sessions / cell</span>
        </div>
        <div className="min-w-[640px] space-y-1">
          <div className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 text-[9px] font-mono text-zinc-600">
            <span />
            {Array.from({ length: 24 }).map((_, h) => (
              <span key={h} className="text-center">{h % 3 === 0 ? h : ''}</span>
            ))}
          </div>
          {data.activityHeatmap.map((row, dayIdx) => (
            <div key={dayIdx} className="grid grid-cols-[44px_repeat(24,minmax(0,1fr))] gap-1 items-center">
              <span className="text-[10px] text-zinc-500">{DAYS_LABEL[dayIdx]}</span>
              {row.map((val, hr) => {
                const intensity = val / heatMax;
                const bg =
                  val === 0
                    ? 'bg-zinc-900/70'
                    : intensity < 0.25
                      ? 'bg-indigo-950'
                      : intensity < 0.5
                        ? 'bg-indigo-800'
                        : intensity < 0.75
                          ? 'bg-indigo-600'
                          : 'bg-emerald-400';
                return (
                  <div
                    key={hr}
                    title={`${DAYS_LABEL[dayIdx]} ${String(hr).padStart(2, '0')}:00 UTC — ${val} active sessions`}
                    className={`h-4 rounded-[3px] ${bg}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* User Last Active & Devices Directory */}
      <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h4 className="text-sm font-semibold text-white">User Last Active & Device Footprint</h4>
            <p className="text-[11px] text-zinc-500">Click any user to open their 360° Inspector</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-zinc-500" />
              <input
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="Search user, OS, browser…"
                className="w-48 rounded-xl border border-zinc-800 bg-zinc-950 pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-indigo-500"
              />
            </div>
            <select
              value={platformFilter}
              onChange={(e) => setPlatformFilter(e.target.value as 'all' | PlatformCategoryId)}
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 outline-none"
            >
              <option value="all">All Platforms</option>
              <option value="desktop_app">Desktop App</option>
              <option value="desktop_web">Desktop Web</option>
              <option value="mobile_app">Mobile App</option>
              <option value="mobile_web">Mobile Web</option>
              <option value="api_other">API / Other</option>
            </select>
          </div>
        </div>

        {/* Presence Filter Chips */}
        <div className="flex flex-wrap gap-1.5">
          {([
            ['all', 'All', data.presence.totalUsers],
            ['online', 'Online 5m', data.presence.online5m],
            ['active_1h', 'Active <1h', data.presence.active1h],
            ['active_24h', 'Today', data.presence.active24h],
            ['active_7d', 'This Week', data.presence.active7d],
            ['dormant', 'Inactive 7d+', data.presence.dormant],
            ['never', 'Never Seen', data.presence.neverSeen],
          ] as const).map(([id, label, count]) => (
            <button
              key={id}
              type="button"
              onClick={() => setPresenceFilter(id)}
              className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium flex items-center gap-1.5 ${
                presenceFilter === id
                  ? 'border-indigo-500/40 bg-indigo-500/15 text-indigo-200'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <span>{label}</span>
              <span className="font-mono text-[10px] opacity-75">{count}</span>
            </button>
          ))}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-zinc-500 border-b border-zinc-800">
                <th className="py-2 pr-3">User</th>
                <th className="py-2 pr-3">Last Active</th>
                <th className="py-2 pr-3">Primary Device / OS</th>
                <th className="py-2 pr-3">All Used Platforms</th>
                <th className="py-2 pr-3 text-right">Sessions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {filteredUsers.map((u) => {
                const sm = statusMeta(u.status);
                return (
                  <tr
                    key={u.userId}
                    onClick={() => onOpenUser(u.userId)}
                    className="hover:bg-zinc-900/50 cursor-pointer"
                  >
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2.5">
                        {u.avatarUrl ? (
                          <img src={u.avatarUrl} alt="" className="h-7 w-7 rounded-full object-cover border border-zinc-800 shrink-0" />
                        ) : (
                          <div className="h-7 w-7 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] font-semibold text-zinc-300 shrink-0">
                            {(u.name || u.username).slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="font-medium text-white flex items-center gap-1 truncate">
                            {u.name || u.username}
                            {u.verified && <CheckCircle2 className="h-3 w-3 text-indigo-400 shrink-0" />}
                          </p>
                          <p className="text-[10px] text-zinc-500">@{u.username}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${sm.dot}`} />
                        <div>
                          <p className={`font-medium ${sm.text}`}>{formatRelative(u.lastActiveAt)}</p>
                          <p className="text-[10px] text-zinc-600 font-mono">
                            {u.lastActiveAt ? new Date(u.lastActiveAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 pr-3">
                      {u.primaryCategory ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-md border px-2 py-0.5 text-[10px] font-medium ${CAT_BADGE[u.primaryCategory]}`}>
                            {u.primaryCategoryLabel} · {u.primaryOs}
                          </span>
                          <span className="text-[10px] text-zinc-500">
                            {u.primaryBrowser}
                            {u.appVersion ? ` v${u.appVersion}` : ''}
                          </span>
                        </div>
                      ) : (
                        <span className="text-zinc-600">—</span>
                      )}
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="flex flex-wrap gap-1">
                        {u.deviceCategories.map((c) => (
                          <span
                            key={c}
                            className={`rounded px-1.5 py-0.5 text-[9px] border ${CAT_BADGE[c]}`}
                          >
                            {CAT_SHORT[c]}
                          </span>
                        ))}
                        {u.deviceCategories.length === 0 && <span className="text-zinc-600">—</span>}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono text-zinc-300">{u.sessionCount}</td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-zinc-500">
                    No users match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
