'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Ban, CheckCircle2, Flag, Hash, Loader2, Trash2, X } from 'lucide-react';
import { adminApi, type ReportItem, type ReportsResponse } from '@/lib/admin-api';

function fmtDate(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function ReportsPanel({
  onOpenUser,
  notify,
}: {
  onOpenUser: (userId: string) => void;
  notify: (msg: string, tone?: 'ok' | 'err') => void;
}) {
  const [status, setStatus] = useState<'all' | 'open' | 'reviewing' | 'resolved' | 'dismissed'>('open');
  const [data, setData] = useState<ReportsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [notesById, setNotesById] = useState<Record<string, string>>({});
  const [newTag, setNewTag] = useState('');
  const [newTagReason, setNewTagReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await adminApi.getReports(status));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load reports', 'err');
    } finally {
      setLoading(false);
    }
  }, [status, notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (
    r: ReportItem,
    nextStatus: ReportItem['status'],
    action: 'none' | 'ban_user' | 'delete_target' = 'none'
  ) => {
    try {
      await adminApi.updateReport(r.id, {
        status: nextStatus,
        moderatorNote: notesById[r.id] || r.moderatorNote || undefined,
        action,
      });
      notify(`Report marked ${nextStatus}${action !== 'none' ? ` (${action})` : ''}`);
      void load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Action failed', 'err');
    }
  };

  return (
    <div className="space-y-5">
      {/* Status Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl border border-zinc-800 bg-[#0c0c10] p-1 gap-1">
          {(['open', 'reviewing', 'resolved', 'dismissed', 'all'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize flex items-center gap-1.5 ${
                status === s ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <span>{s}</span>
              {s !== 'all' && (
                <span className="font-mono text-[10px] opacity-80">{data?.counts?.[s] ?? 0}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Reports Queue */}
      <div className="space-y-3">
        {loading && !data ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading moderation queue…
          </div>
        ) : data && data.reports.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-[#0c0c10] p-10 text-center text-sm text-zinc-500">
            <Flag className="h-6 w-6 mx-auto mb-2 text-zinc-600" />
            No {status === 'all' ? '' : status} reports in the queue.
          </div>
        ) : (
          data?.reports.map((r) => (
            <div key={r.id} className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold uppercase text-amber-300">
                      {r.targetType}
                    </span>
                    <span className="text-sm font-semibold text-white">{r.reason}</span>
                    <span className="rounded bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-[10px] uppercase text-zinc-400">
                      {r.status}
                    </span>
                  </div>
                  {r.details && <p className="text-xs text-zinc-300">{r.details}</p>}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500">
                    <span>
                      Reporter:{' '}
                      {r.reporter ? (
                        <button
                          type="button"
                          onClick={() => onOpenUser(r.reporter!.userId)}
                          className="text-indigo-300 hover:underline"
                        >
                          @{r.reporter.username}
                        </button>
                      ) : (
                        'unknown'
                      )}
                    </span>
                    {r.targetOwner && (
                      <span>
                        Target owner:{' '}
                        <button
                          type="button"
                          onClick={() => onOpenUser(r.targetOwner!.userId)}
                          className="text-rose-300 hover:underline"
                        >
                          @{r.targetOwner.username}
                        </button>
                      </span>
                    )}
                    <span className="font-mono">Target: {r.targetId}</span>
                    <span>{fmtDate(r.createdAt)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-800/70">
                <input
                  value={notesById[r.id] ?? r.moderatorNote ?? ''}
                  onChange={(e) => setNotesById((p) => ({ ...p, [r.id]: e.target.value }))}
                  placeholder="Moderator note…"
                  className="flex-1 min-w-[180px] rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  onClick={() => act(r, 'reviewing')}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1.5 text-[11px] text-zinc-200"
                >
                  Reviewing
                </button>
                <button
                  type="button"
                  onClick={() => act(r, 'resolved')}
                  className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-2.5 py-1.5 text-[11px] text-emerald-300"
                >
                  <CheckCircle2 className="h-3 w-3" /> Resolve
                </button>
                <button
                  type="button"
                  onClick={() => act(r, 'dismissed')}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1.5 text-[11px] text-zinc-400"
                >
                  Dismiss
                </button>
                {r.targetType !== 'user' && (
                  <button
                    type="button"
                    onClick={() => act(r, 'resolved', 'delete_target')}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1.5 text-[11px] text-rose-300"
                  >
                    <Trash2 className="h-3 w-3" /> Delete Content
                  </button>
                )}
                {r.targetOwner && (
                  <button
                    type="button"
                    onClick={() => act(r, 'resolved', 'ban_user')}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-600/20 hover:bg-rose-600/30 px-2.5 py-1.5 text-[11px] text-rose-200"
                  >
                    <Ban className="h-3 w-3" /> Ban User
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Banned Hashtags Manager */}
      <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Hash className="h-4 w-4 text-rose-400" />
          <h4 className="text-sm font-semibold text-white">Banned Hashtags</h4>
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            placeholder="#hashtag"
            className="w-44 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-rose-500/60"
          />
          <input
            value={newTagReason}
            onChange={(e) => setNewTagReason(e.target.value)}
            placeholder="Reason (optional)"
            className="flex-1 min-w-[180px] rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none"
          />
          <button
            type="button"
            disabled={!newTag.trim()}
            onClick={async () => {
              await adminApi.banHashtag(newTag.trim(), newTagReason.trim() || undefined);
              setNewTag('');
              setNewTagReason('');
              notify('Hashtag banned');
              void load();
            }}
            className="rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 px-4 py-2 text-xs font-semibold text-white"
          >
            Ban Tag
          </button>
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {data?.bannedHashtags?.map((h) => (
            <span
              key={h.tag}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs text-rose-200"
              title={h.reason || undefined}
            >
              #{h.tag}
              <button
                type="button"
                onClick={async () => {
                  await adminApi.unbanHashtag(h.tag);
                  notify(`Unbanned #${h.tag}`);
                  void load();
                }}
                className="text-rose-400 hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          {(!data?.bannedHashtags || data.bannedHashtags.length === 0) && (
            <span className="text-xs text-zinc-500">No banned hashtags.</span>
          )}
        </div>
      </div>
    </div>
  );
}
