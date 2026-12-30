'use client';

import React, { useEffect, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminApi, type AnalyticsRange, type AnalyticsResponse } from '@/lib/admin-api';
import { useAdmin } from '@/components/admin-shell';
import { Avatar, formatNum, MetricCard, PageHeader, PageLoading } from '@/components/ui-bits';

const RANGES: AnalyticsRange[] = ['24h', '7d', '30d', '90d', '365d', 'all'];

export function AnalyticsPage() {
  const { notify, openUser, refreshTick } = useAdmin();
  const [range, setRange] = useState<AnalyticsRange>('30d');
  const [data, setData] = useState<AnalyticsResponse | null>(null);

  useEffect(() => {
    adminApi
      .getAnalytics(range)
      .then(setData)
      .catch((err) => notify(err instanceof Error ? err.message : 'Failed to load analytics', 'err'));
  }, [range, notify, refreshTick]);

  if (!data) return <PageLoading />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Growth & Content Analytics"
        description="Signups, posts, reels, engagement totals, channel breakdown, and top creators."
        actions={
          <div className="inline-flex rounded-md border border-zinc-800 bg-zinc-950 p-0.5 gap-0.5">
            {RANGES.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-2.5 py-1 rounded text-[11px] font-medium uppercase ${
                  range === r ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <MetricCard label="Reel Views" value={formatNum(data.engagement.reelViews)} />
        <MetricCard label="Total Likes" value={formatNum(data.engagement.totalLikes)} sub={`${data.engagement.postLikes} posts · ${data.engagement.reelLikes} reels`} />
        <MetricCard label="Comments" value={formatNum(data.engagement.totalComments)} />
        <MetricCard label="Shares" value={formatNum(data.engagement.totalShares)} />
        <MetricCard label="Saves" value={formatNum(data.engagement.totalSaves)} />
        <MetricCard label="Verified Rate" value={`${data.funnel.verifiedRate}%`} sub={`Open spaces ${data.funnel.openSpaceRate}%`} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
          <h3 className="text-xs font-semibold text-white">Daily Signups & Content ({data.range.toUpperCase()})</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.series}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f1f23" />
                <XAxis dataKey="label" stroke="#71717a" fontSize={11} />
                <YAxis stroke="#71717a" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ background: '#111114', border: '1px solid #27272a', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="users" name="Signups" fill="#e4e4e7" radius={[3, 3, 0, 0]} />
                <Bar dataKey="posts" name="Posts" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="reels" name="Reels" fill="#10b981" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
          <h3 className="text-xs font-semibold text-white">Channel Types</h3>
          <div className="space-y-2.5">
            {data.channelTypes.map((c) => {
              const max = data.channelTypes[0]?.count || 1;
              return (
                <div key={c.kind} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="capitalize text-zinc-300">{c.kind}</span>
                    <span className="tabular-nums font-mono text-white">{c.count}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                    <div className="h-full rounded-full bg-zinc-300" style={{ width: `${Math.max(4, Math.round((c.count / max) * 100))}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-800/80 bg-[#101013] overflow-x-auto">
        <div className="px-4 py-3 border-b border-zinc-800">
          <h3 className="text-xs font-semibold text-white">Top Creators</h3>
        </div>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-zinc-500 border-b border-zinc-800 bg-zinc-950/50">
              <th className="p-3 font-medium">#</th>
              <th className="p-3 font-medium">Creator</th>
              <th className="p-3 font-medium">Followers</th>
              <th className="p-3 font-medium">Following</th>
              <th className="p-3 font-medium">Verified</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/60">
            {data.topCreators.map((u, idx) => (
              <tr key={u.userId} onClick={() => openUser(u.userId)} className="hover:bg-zinc-900/40 cursor-pointer">
                <td className="p-3 font-mono text-zinc-500">{idx + 1}</td>
                <td className="p-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar src={u.avatarUrl} name={u.name || u.username} />
                    <div>
                      <p className="font-medium text-white flex items-center gap-1">
                        {u.name || u.username}
                        {u.verified && <CheckCircle2 className="h-3 w-3 text-zinc-300" />}
                      </p>
                      <p className="text-[11px] text-zinc-500">@{u.username}</p>
                    </div>
                  </div>
                </td>
                <td className="p-3 tabular-nums font-semibold text-white">{u.followerCount}</td>
                <td className="p-3 tabular-nums text-zinc-400">{u.followingCount}</td>
                <td className="p-3 text-zinc-400">{u.verified ? 'Yes' : 'No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
