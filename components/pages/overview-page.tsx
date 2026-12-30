'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  adminApi,
  type InsightsResponse,
  type OverviewResponse,
  type SpacesAnalyticsResponse,
} from '@/lib/admin-api';
import { useAdmin } from '@/components/admin-shell';
import { Avatar, formatNum, MetricCard, PageHeader, PageLoading } from '@/components/ui-bits';

export function OverviewPage() {
  const { notify, openSpace, refreshTick } = useAdmin();
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [insights, setInsights] = useState<InsightsResponse | null>(null);
  const [spaceStats, setSpaceStats] = useState<SpacesAnalyticsResponse | null>(null);

  useEffect(() => {
    Promise.all([
      adminApi.getOverview(),
      adminApi.getInsights(14).catch(() => null),
      adminApi.getSpacesAnalytics(14).catch(() => null),
    ])
      .then(([ov, ins, sp]) => {
        setOverview(ov);
        setInsights(ins);
        setSpaceStats(sp);
      })
      .catch((err) => notify(err instanceof Error ? err.message : 'Failed to load overview', 'err'));
  }, [notify, refreshTick]);

  if (!overview) return <PageLoading />;

  const k = overview.kpis;
  const primaryShare = insights?.platformShare.primaryUsers.categories || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        description="Core platform metrics across accounts, messaging, spaces, voice, and media."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
        <MetricCard label="Total Users" value={formatNum(k.totalUsers)} sub={`${k.verifiedUsers} verified · ${k.bannedUsers} banned`} />
        <MetricCard label="Messages Today" value={formatNum(insights?.chat.summary.todayMessages ?? k.messagesToday)} sub={insights ? `${formatNum(insights.chat.summary.totalMessages)} in 14d` : undefined} />
        <MetricCard label="Active (24h)" value={insights ? insights.presence.online5m + insights.presence.active1h + insights.presence.active24h : '—'} sub={insights ? `${insights.presence.online5m} online now` : undefined} />
        <MetricCard label="Spaces" value={formatNum(k.totalSpaces)} sub={`${k.totalChannels} channels`} />
        <MetricCard label="Space Voice (14d)" value={`${spaceStats?.totals.voiceMinutes ?? 0}m`} sub={`${k.activeVoiceUsers} live now`} />
        <MetricCard label="Content & Bots" value={formatNum(k.totalPosts + k.totalReels + k.totalStories)} sub={`${k.totalBots} bots registered`} />
      </div>

      {/* Growth + Platform Share */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white">30-Day Growth</h3>
            <Link href="/analytics" className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white">
              Details <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overview.growthSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f1f23" />
                <XAxis dataKey="label" stroke="#71717a" fontSize={11} />
                <YAxis stroke="#71717a" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ background: '#111114', border: '1px solid #27272a', borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="users" name="Users" stroke="#e4e4e7" fill="#e4e4e7" fillOpacity={0.08} strokeWidth={1.75} />
                <Area type="monotone" dataKey="reels" name="Reels" stroke="#10b981" fill="#10b981" fillOpacity={0.08} strokeWidth={1.5} />
                <Area type="monotone" dataKey="posts" name="Posts" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.08} strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white">Primary Device Share</h3>
            <Link href="/insights" className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white">
              All OS <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          {primaryShare.length === 0 ? (
            <p className="text-xs text-zinc-500">No session data.</p>
          ) : (
            <div className="space-y-3">
              {primaryShare.map((cat) => (
                <div key={cat.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-200 font-medium">{cat.label}</span>
                    <span className="tabular-nums font-mono text-white">{cat.pct}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                    <div className="h-full rounded-full bg-zinc-200" style={{ width: `${Math.max(2, cat.pct)}%` }} />
                  </div>
                  <p className="text-[10px] text-zinc-500 tabular-nums">
                    {cat.children.map((ch) => `${ch.os} ${ch.pctOfTotal}%`).join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Top Spaces + Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white">Top Spaces</h3>
            <Link href="/spaces" className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white">
              Manage <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="divide-y divide-zinc-800/60">
            {overview.topSpaces.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => openSpace(s.id)}
                className="w-full py-2 flex items-center justify-between gap-3 text-left hover:bg-zinc-900/50 px-1.5 rounded"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar src={s.iconUrl} name={s.name} size="md" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white truncate flex items-center gap-1">
                      {s.name}
                      {s.verified && <CheckCircle2 className="h-3 w-3 text-zinc-300 shrink-0" />}
                    </p>
                    <p className="text-[10px] text-zinc-500 capitalize">{s.visibility}</p>
                  </div>
                </div>
                <span className="text-xs tabular-nums text-zinc-300 shrink-0">{s.memberCount} members</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
          <h3 className="text-xs font-semibold text-white">Quick Jump</h3>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {[
              ['/users', 'User Directory', `${k.totalUsers} accounts`],
              ['/spaces', 'Spaces & Voice Mins', `${spaceStats?.totals.voiceMinutes ?? 0}m voice`],
              ['/insights', 'Chat & Device Share', `${insights?.chat.summary.avgStickinessPct ?? 0}% stickiness`],
              ['/reports', 'Reports Queue', 'Moderation & tags'],
              ['/social', 'Media & Social', 'Storage & sticker packs'],
              ['/ops', 'Ops & RBAC', 'DB, Redis & roles'],
            ].map(([href, label, sub]) => (
              <Link
                key={href}
                href={href}
                className="rounded-md border border-zinc-800/80 bg-zinc-950/60 hover:bg-zinc-900 px-3 py-2.5 transition-colors"
              >
                <p className="font-medium text-zinc-100">{label}</p>
                <p className="text-[10px] text-zinc-500 mt-0.5">{sub}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
