'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Download, Search, Trash2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  adminApi,
  type ManagedSpace,
  type SpacesAnalyticsResponse,
} from '@/lib/admin-api';
import { useAdmin } from '@/components/admin-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Avatar, formatDate, MetricCard, PageHeader, PageLoading } from '@/components/ui-bits';

export function SpacesPage() {
  const { notify, openSpace, refreshTick } = useAdmin();
  const [days, setDays] = useState<7 | 14 | 30 | 90>(30);
  const [analytics, setAnalytics] = useState<SpacesAnalyticsResponse | null>(null);
  const [spaces, setSpaces] = useState<ManagedSpace[]>([]);
  const [q, setQ] = useState('');
  const [vis, setVis] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmWord?: string;
    confirmLabel?: string;
    run: () => Promise<void>;
  } | null>(null);

  const load = useCallback(async () => {
    try {
      const [sp, an] = await Promise.all([
        adminApi.getSpaces({ q, visibility: vis }),
        adminApi.getSpacesAnalytics(days),
      ]);
      setSpaces(sp.spaces);
      setAnalytics(an);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load spaces', 'err');
    } finally {
      setLoading(false);
    }
  }, [q, vis, days, notify]);

  useEffect(() => {
    void load();
  }, [load, refreshTick]);

  const statsMap = useMemo(
    () => new Map((analytics?.leaderboard || []).map((r) => [r.spaceId, r])),
    [analytics]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Spaces & Voice Analytics"
        description="Space directory, voice minutes, message volume, top channels, and recent space audit logs."
        actions={
          <>
            <div className="inline-flex rounded-md border border-zinc-800 bg-zinc-950 p-0.5 gap-0.5">
              {([7, 14, 30, 90] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`px-2.5 py-1 rounded text-[11px] font-medium ${
                    days === d ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-200'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => adminApi.downloadCsv('spaces').catch(() => notify('Export failed', 'err'))}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
          </>
        }
      />

      {analytics && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
            <MetricCard label="Total Spaces" value={analytics.totals.spaces} sub={`${analytics.totals.channels} channels`} />
            <MetricCard label={`Voice Mins (${days}d)`} value={`${analytics.totals.voiceMinutes}m`} sub={`${analytics.totals.voiceChannels} voice channels`} />
            <MetricCard label={`Messages (${days}d)`} value={analytics.totals.messages.toLocaleString()} sub={`${analytics.totals.textChannels} text channels`} />
            <MetricCard label={`Net Joins (${days}d)`} value={analytics.totals.joins - analytics.totals.leaves} sub={`+${analytics.totals.joins} / -${analytics.totals.leaves}`} />
            <MetricCard label={`Reactions (${days}d)`} value={analytics.totals.reactions} />
            <MetricCard label="Special Channels" value={analytics.totals.announcementChannels + analytics.totals.forumChannels} sub={`${analytics.totals.announcementChannels} ann · ${analytics.totals.forumChannels} forum`} />
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <div className="xl:col-span-2 rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
              <h3 className="text-xs font-semibold text-white">Daily Space Messages & Voice Minutes</h3>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.dailySeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f1f23" />
                    <XAxis dataKey="label" stroke="#71717a" fontSize={11} />
                    <YAxis stroke="#71717a" fontSize={11} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: '#111114', border: '1px solid #27272a', borderRadius: 8, fontSize: 12 }} />
                    <Bar dataKey="messages" name="Messages" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                    <Bar dataKey="voiceMinutes" name="Voice Mins" fill="#10b981" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
              <h3 className="text-xs font-semibold text-white">Top Active Channels</h3>
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {analytics.topChannels.map((ch) => (
                  <button
                    key={ch.channelId}
                    type="button"
                    onClick={() => openSpace(ch.spaceId)}
                    className="w-full flex items-center justify-between gap-2 rounded-md bg-zinc-950/60 hover:bg-zinc-900 px-2.5 py-2 text-left text-xs"
                  >
                    <div className="min-w-0">
                      <p className="text-white font-medium truncate">#{ch.channelName}</p>
                      <p className="text-[10px] text-zinc-500 truncate">{ch.spaceName} · {ch.kind}</p>
                    </div>
                    <span className="font-mono text-[11px] text-zinc-300 shrink-0 tabular-nums">{ch.messages} msgs</span>
                  </button>
                ))}
                {analytics.topChannels.length === 0 && <p className="text-xs text-zinc-500">No channel stats recorded yet.</p>}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Search & Bulk Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-zinc-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search spaces…"
            className="w-full rounded-md border border-zinc-800 bg-[#101013] pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
          />
        </div>
        <select
          value={vis}
          onChange={(e) => setVis(e.target.value)}
          className="rounded-md border border-zinc-800 bg-[#101013] px-3 py-1.5 text-xs text-zinc-200 outline-none"
        >
          <option value="all">All Visibility</option>
          <option value="open">Open</option>
          <option value="public">Public</option>
          <option value="unlisted">Unlisted</option>
          <option value="private">Private</option>
        </select>
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs">
          <span className="font-medium text-white">{selected.length} spaces selected</span>
          <div className="flex items-center gap-1.5">
            {(['verify', 'unverify', 'delete'] as const).map((act) => (
              <button
                key={act}
                type="button"
                onClick={() => {
                  const run = async () => {
                    const r = await adminApi.bulkAction({ resource: 'spaces', action: act, ids: selected });
                    notify(`Bulk ${act}: ${r.affected} spaces affected`);
                    setSelected([]);
                    setConfirmState(null);
                    void load();
                  };
                  if (act === 'delete') {
                    setConfirmState({
                      title: `Delete ${selected.length} spaces?`,
                      description: 'This permanently deletes all selected spaces.',
                      confirmWord: 'DELETE',
                      confirmLabel: 'Delete Spaces',
                      run,
                    });
                  } else {
                    void run();
                  }
                }}
                className={`rounded border px-2.5 py-1 text-[11px] capitalize ${
                  act === 'delete'
                    ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                    : 'border-zinc-700 bg-zinc-950 text-zinc-200'
                }`}
              >
                {act}
              </button>
            ))}
            <button type="button" onClick={() => setSelected([])} className="px-2 py-1 text-[11px] text-zinc-400 hover:text-white">
              Clear
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <PageLoading />
      ) : (
        <div className="rounded-lg border border-zinc-800/80 bg-[#101013] overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-zinc-500 border-b border-zinc-800 bg-zinc-950/50">
                <th className="p-3 w-8">
                  <input
                    type="checkbox"
                    checked={spaces.length > 0 && selected.length === spaces.length}
                    onChange={(e) => setSelected(e.target.checked ? spaces.map((s) => s.id) : [])}
                  />
                </th>
                <th className="p-3 font-medium">Space</th>
                <th className="p-3 font-medium">Members</th>
                <th className="p-3 font-medium">Voice ({days}d)</th>
                <th className="p-3 font-medium">Msgs ({days}d)</th>
                <th className="p-3 font-medium">Net Flow</th>
                <th className="p-3 font-medium">Visibility</th>
                <th className="p-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {spaces.map((s) => {
                const st = statsMap.get(s.id);
                return (
                  <tr key={s.id} className="hover:bg-zinc-900/40">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selected.includes(s.id)}
                        onChange={(e) =>
                          setSelected((prev) => (e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)))
                        }
                      />
                    </td>
                    <td className="p-3">
                      <button type="button" onClick={() => openSpace(s.id)} className="flex items-center gap-2.5 text-left group">
                        <Avatar src={s.iconUrl} name={s.name} size="md" />
                        <div>
                          <p className="font-medium text-white group-hover:underline flex items-center gap-1">
                            {s.name}
                            {s.verified && <CheckCircle2 className="h-3 w-3 text-zinc-300" />}
                          </p>
                          <p className="text-[10px] text-zinc-500">{s.category || 'General'}</p>
                        </div>
                      </button>
                    </td>
                    <td className="p-3 tabular-nums text-zinc-300">{s.memberCount}</td>
                    <td className="p-3 tabular-nums font-mono text-emerald-400">{st?.voiceMinutes ?? 0}m</td>
                    <td className="p-3 tabular-nums font-mono text-zinc-300">{st?.messagesTotal ?? 0}</td>
                    <td className="p-3 tabular-nums text-zinc-400">
                      {st ? `+${st.joins} / -${st.leaves}` : '—'}
                    </td>
                    <td className="p-3">
                      <select
                        value={s.visibility}
                        onChange={async (e) => {
                          await adminApi.updateSpaceVisibility(s.id, e.target.value as ManagedSpace['visibility']);
                          notify('Visibility updated');
                          void load();
                        }}
                        className="rounded border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-200 outline-none"
                      >
                        <option value="open">Open</option>
                        <option value="public">Public</option>
                        <option value="unlisted">Unlisted</option>
                        <option value="private">Private</option>
                      </select>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminApi.toggleSpaceVerify(s.id, !s.verified);
                            notify(s.verified ? 'Unverified space' : 'Space verified');
                            void load();
                          }}
                          className="rounded border border-zinc-800 hover:bg-zinc-800 px-2 py-1 text-[11px] text-zinc-300"
                        >
                          {s.verified ? 'Unverify' : 'Verify'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: `Delete "${s.name}"?`,
                              description: 'This permanently deletes the space. Type its exact name to confirm.',
                              confirmWord: s.name,
                              confirmLabel: 'Delete',
                              run: async () => {
                                await adminApi.deleteSpace(s.id);
                                notify('Space deleted');
                                setConfirmState(null);
                                void load();
                              },
                            })
                          }
                          className="rounded border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 p-1.5 text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Recent Space Audit Log */}
      {analytics && analytics.recentAuditLogs.length > 0 && (
        <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
          <h3 className="text-xs font-semibold text-white">Recent Space Events (space_audit_log)</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-zinc-500 border-b border-zinc-800">
                  <th className="py-2 pr-3 font-medium">Time</th>
                  <th className="py-2 pr-3 font-medium">Space</th>
                  <th className="py-2 pr-3 font-medium">Action</th>
                  <th className="py-2 font-medium">Target</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {analytics.recentAuditLogs.slice(0, 20).map((a) => (
                  <tr key={a.id} className="hover:bg-zinc-900/40">
                    <td className="py-2 pr-3 text-zinc-500 whitespace-nowrap">{formatDate(a.createdAt)}</td>
                    <td className="py-2 pr-3">
                      <button type="button" onClick={() => openSpace(a.spaceId)} className="text-zinc-200 hover:underline">
                        {a.spaceName}
                      </button>
                    </td>
                    <td className="py-2 pr-3 font-mono text-[11px] text-zinc-300">{a.action}</td>
                    <td className="py-2 font-mono text-[10px] text-zinc-500">{a.targetId || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmWord={confirmState?.confirmWord}
        confirmLabel={confirmState?.confirmLabel}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => confirmState?.run()}
      />
    </div>
  );
}
