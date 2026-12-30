'use client';

import React, { useEffect, useState } from 'react';
import { ExternalLink, Sticker } from 'lucide-react';
import { adminApi, type SocialMediaStatsResponse } from '@/lib/admin-api';
import { useAdmin } from '@/components/admin-shell';
import { Avatar, formatDate, MetricCard, PageHeader, PageLoading } from '@/components/ui-bits';

export function SocialPage() {
  const { notify, openUser, refreshTick } = useAdmin();
  const [data, setData] = useState<SocialMediaStatsResponse | null>(null);

  useEffect(() => {
    adminApi
      .getSocialMediaStats()
      .then(setData)
      .catch((err) => notify(err instanceof Error ? err.message : 'Failed to load media & social stats', 'err'));
  }, [notify, refreshTick]);

  if (!data) return <PageLoading />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Media Storage & Social Graph"
        description="Uploaded media footprint, profile visits, follow/unfollow churn, content shares, and sticker packs."
      />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <MetricCard label="Media Files" value={data.storage.totalFiles} />
        <MetricCard label="Storage Used" value={`${data.storage.totalMb} MB`} />
        <MetricCard label="Profile Visits" value={data.social.profileVisits} />
        <MetricCard label="Follows" value={data.social.follows} sub={`${data.social.unfollows} unfollows`} />
        <MetricCard label="Content Shares" value={data.social.totalShares} />
        <MetricCard label="Sticker Packs" value={data.stickerPacks.length} />
      </div>

      {/* Media breakdown + top storage users */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
          <h3 className="text-xs font-semibold text-white">Storage by Media Type</h3>
          <div className="space-y-2.5">
            {data.storage.byType.map((t) => {
              const pct = data.storage.totalMb > 0 ? Math.round((t.mb / data.storage.totalMb) * 100) : 0;
              return (
                <div key={t.type} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="capitalize text-zinc-200">{t.type}</span>
                    <span className="tabular-nums font-mono text-zinc-300">
                      {t.mb} MB <span className="text-zinc-500">({t.count} files · {pct}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                    <div className="h-full rounded-full bg-zinc-300" style={{ width: `${Math.max(2, pct)}%` }} />
                  </div>
                </div>
              );
            })}
            {data.storage.byType.length === 0 && <p className="text-xs text-zinc-500">No media files stored.</p>}
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
          <h3 className="text-xs font-semibold text-white">Top Storage Users</h3>
          <div className="divide-y divide-zinc-800/60">
            {data.storage.topUsers.map((u) => (
              <button
                key={u.userId}
                type="button"
                onClick={() => openUser(u.userId)}
                className="w-full py-2 flex items-center justify-between text-left hover:bg-zinc-900/40 px-1 rounded text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Avatar src={u.avatarUrl} name={u.name || u.username} />
                  <span className="text-zinc-200 truncate">@{u.username}</span>
                </div>
                <span className="tabular-nums font-mono text-zinc-300 shrink-0">
                  {u.mb} MB <span className="text-zinc-500">({u.files})</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Top Visited Profiles + Shares */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
          <h3 className="text-xs font-semibold text-white">Most Visited Profiles</h3>
          <div className="divide-y divide-zinc-800/60">
            {data.social.topVisited.map((v) => (
              <button
                key={v.userId}
                type="button"
                onClick={() => openUser(v.userId)}
                className="w-full py-2 flex items-center justify-between text-left hover:bg-zinc-900/40 px-1 rounded text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Avatar src={v.avatarUrl} name={v.name || v.username} />
                  <span className="text-zinc-200 truncate">@{v.username}</span>
                </div>
                <span className="tabular-nums font-mono text-zinc-300 shrink-0">
                  {v.visits} visits <span className="text-zinc-500">({v.uniqueVisitors} unique)</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
          <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
            <Sticker className="h-3.5 w-3.5 text-zinc-400" /> Sticker Packs
          </h3>
          <div className="space-y-2">
            {data.stickerPacks.map((p) => (
              <div key={p.id} className="flex items-center justify-between rounded-md border border-zinc-800/70 bg-zinc-950/60 px-3 py-2 text-xs">
                <div className="min-w-0">
                  <p className="font-medium text-white truncate">{p.name}</p>
                  <p className="text-[10px] text-zinc-500">
                    {p.isPublic ? 'Public' : 'Private'}
                    {p.shareCode ? ` · ${p.shareCode}` : ''}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-zinc-300 shrink-0 tabular-nums">
                  {p.installCount} installs · {p.usageCount} uses
                </span>
              </div>
            ))}
            {data.stickerPacks.length === 0 && <p className="text-xs text-zinc-500">No sticker packs yet.</p>}
          </div>
        </div>
      </div>

      {/* Recent Media Uploads */}
      <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
        <h3 className="text-xs font-semibold text-white">Recent Media Uploads</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-zinc-500 border-b border-zinc-800">
                <th className="py-2 pr-3 font-medium">User</th>
                <th className="py-2 pr-3 font-medium">Type</th>
                <th className="py-2 pr-3 font-medium">Size</th>
                <th className="py-2 pr-3 font-medium">Uploaded</th>
                <th className="py-2 font-medium text-right">File</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {data.storage.recent.map((m) => (
                <tr key={m.id} className="hover:bg-zinc-900/40">
                  <td className="py-2 pr-3">
                    <button type="button" onClick={() => openUser(m.user.userId)} className="text-zinc-200 hover:underline">
                      @{m.user.username}
                    </button>
                  </td>
                  <td className="py-2 pr-3 capitalize text-zinc-300">{m.mediaType}</td>
                  <td className="py-2 pr-3 font-mono tabular-nums text-zinc-300">{m.mb} MB</td>
                  <td className="py-2 pr-3 text-zinc-500 whitespace-nowrap">{formatDate(m.createdAt)}</td>
                  <td className="py-2 text-right">
                    {m.url ? (
                      <a href={m.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-zinc-400 hover:text-white">
                        Open <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
