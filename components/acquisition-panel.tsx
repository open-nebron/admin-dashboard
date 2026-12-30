'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Globe, Layers, Loader2, TrendingUp, Users } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi, type AcquisitionResponse } from '@/lib/admin-api';

export function AcquisitionPanel({
  onOpenSpace,
  notify,
}: {
  onOpenSpace: (spaceId: string) => void;
  notify: (msg: string, tone?: 'ok' | 'err') => void;
}) {
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const [data, setData] = useState<AcquisitionResponse | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await adminApi.getAcquisition(days));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load acquisition data', 'err');
    } finally {
      setLoading(false);
    }
  }, [days, notify]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-xs text-zinc-400">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading acquisition analytics…
      </div>
    );
  }

  if (!data) return null;

  const inviteShare =
    data.signupsInRange > 0
      ? Math.round((data.spaceInviteSignupsInRange / data.signupsInRange) * 100)
      : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">Acquisition, Attribution & Retention</h3>
          <p className="text-[11px] text-zinc-500">Live MongoDB signup sources, invite performance & cohort retention</p>
        </div>
        <div className="inline-flex rounded-xl border border-zinc-800 bg-[#0c0c10] p-1 gap-1">
          {([7, 30, 90] as const).map((d) => (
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

      {/* KPIs + Retention */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span>Signups ({days}d)</span>
            <Users className="h-3.5 w-3.5 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-white mt-2">{data.signupsInRange}</p>
          <p className="text-[10px] text-zinc-500">{data.totalUsers} total users</p>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span>Space Invite Share</span>
            <Layers className="h-3.5 w-3.5 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400 mt-2">{inviteShare}%</p>
          <p className="text-[10px] text-zinc-500">{data.spaceInviteSignupsInRange} via space link</p>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
          <p className="text-[11px] text-zinc-400">D1 Retention</p>
          <p className="text-2xl font-bold text-white mt-2">{data.retention.d1Pct}%</p>
          <p className="text-[10px] text-zinc-500">n={data.retention.d1Eligible} eligible</p>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
          <p className="text-[11px] text-zinc-400">D7 Retention</p>
          <p className="text-2xl font-bold text-white mt-2">{data.retention.d7Pct}%</p>
          <p className="text-[10px] text-zinc-500">n={data.retention.d7Eligible} eligible</p>
        </div>
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
          <p className="text-[11px] text-zinc-400">D30 Retention</p>
          <p className="text-2xl font-bold text-white mt-2">{data.retention.d30Pct}%</p>
          <p className="text-[10px] text-zinc-500">n={data.retention.d30Eligible} eligible</p>
        </div>
      </div>

      {/* Daily Trend */}
      <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5">
        <h4 className="text-xs font-semibold text-white mb-3 flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-indigo-400" /> Daily Signups vs Space-Invite Signups
        </h4>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.dailySeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f1f26" />
              <XAxis dataKey="label" stroke="#71717a" fontSize={11} />
              <YAxis stroke="#71717a" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={{ background: '#111116', border: '1px solid #27272a', borderRadius: 10, fontSize: 12 }} />
              <Area type="monotone" dataKey="total" name="Total Signups" stroke="#6366f1" fill="#6366f1" fillOpacity={0.2} />
              <Area type="monotone" dataKey="spaceInvite" name="Space Invite" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Platforms & Referrers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
          <h4 className="text-xs font-semibold text-white">Signups by Platform</h4>
          {data.byPlatform.length === 0 ? (
            <p className="text-xs text-zinc-500">No platform attribution data yet.</p>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.byPlatform} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f1f26" />
                  <XAxis type="number" stroke="#71717a" fontSize={11} allowDecimals={false} />
                  <YAxis type="category" dataKey="platform" stroke="#a1a1aa" fontSize={11} width={100} />
                  <Tooltip contentStyle={{ background: '#111116', border: '1px solid #27272a', borderRadius: 10, fontSize: 12 }} />
                  <Bar dataKey="count" name="Users" fill="#6366f1" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
          <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
            <Globe className="h-3.5 w-3.5 text-sky-400" /> Top Referrers
          </h4>
          {data.byReferrer.length === 0 ? (
            <p className="text-xs text-zinc-500">No referrer domains recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {data.byReferrer.map((r) => {
                const max = data.byReferrer[0]?.count || 1;
                return (
                  <div key={r.referrer} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-200 truncate max-w-[75%]">{r.referrer}</span>
                      <span className="font-mono text-sky-400">{r.count}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                      <div className="h-full rounded-full bg-sky-500" style={{ width: `${Math.max(4, Math.round((r.count / max) * 100))}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Top Referring Spaces & Invites */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
          <h4 className="text-xs font-semibold text-white">Top Referring Spaces (New Signups)</h4>
          {data.bySpace.length === 0 ? (
            <p className="text-xs text-zinc-500">No space-invite signups yet.</p>
          ) : (
            <div className="space-y-1.5">
              {data.bySpace.map((s) => (
                <button
                  key={s.spaceId}
                  type="button"
                  onClick={() => onOpenSpace(s.spaceId)}
                  className="w-full flex items-center justify-between rounded-xl bg-zinc-900/60 hover:bg-zinc-900 px-3 py-2 text-xs"
                >
                  <span className="truncate text-white font-medium">{s.spaceName}</span>
                  <span className="rounded-md bg-emerald-500/15 border border-emerald-500/25 px-2 py-0.5 font-mono text-[11px] text-emerald-300">
                    {s.count} signups
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
          <h4 className="text-xs font-semibold text-white">Top Used Invite Codes</h4>
          {data.topInvites.length === 0 ? (
            <p className="text-xs text-zinc-500">No invite uses recorded yet.</p>
          ) : (
            <div className="space-y-1.5">
              {data.topInvites.map((inv) => (
                <button
                  key={`${inv.spaceId}-${inv.code}`}
                  type="button"
                  onClick={() => onOpenSpace(inv.spaceId)}
                  className="w-full flex items-center justify-between gap-2 rounded-xl bg-zinc-900/60 hover:bg-zinc-900 px-3 py-2 text-xs"
                >
                  <div className="min-w-0 text-left">
                    <span className="font-mono text-indigo-300">{inv.code}</span>
                    <span className="text-zinc-500 ml-2">{inv.spaceName}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {inv.revoked && (
                      <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] text-rose-300">Revoked</span>
                    )}
                    <span className="font-mono text-zinc-200">{inv.uses} uses</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
