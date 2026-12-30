'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  ExternalLink,
  Link2,
  Loader2,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { adminApi, WEB_URL, type SpaceDetailResponse } from '@/lib/admin-api';
import { ConfirmDialog } from '@/components/confirm-dialog';

function fmtDate(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export function SpaceInspector({
  spaceId,
  onClose,
  onChanged,
  onOpenUser,
  notify,
}: {
  spaceId: string | null;
  onClose: () => void;
  onChanged: () => void;
  onOpenUser: (userId: string) => void;
  notify: (msg: string, tone?: 'ok' | 'err') => void;
}) {
  const [data, setData] = useState<SpaceDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [newOwnerId, setNewOwnerId] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmTransfer, setConfirmTransfer] = useState(false);

  const load = useCallback(async () => {
    if (!spaceId) return;
    setLoading(true);
    try {
      setData(await adminApi.getSpaceDetail(spaceId));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load space', 'err');
    } finally {
      setLoading(false);
    }
  }, [spaceId, notify]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!spaceId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [spaceId, onClose]);

  if (!spaceId) return null;

  const s = data?.space;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]" onClick={onClose}>
      <aside
        className="w-full max-w-xl h-full overflow-y-auto border-l border-zinc-800 bg-[#0b0b0e] p-5 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800/80 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            {s?.iconUrl ? (
              <img src={s.iconUrl} alt="" className="h-12 w-12 rounded-lg object-cover border border-zinc-800 shrink-0" />
            ) : (
              <div className="h-12 w-12 rounded-lg bg-zinc-800 flex items-center justify-center text-sm font-bold text-zinc-300 shrink-0">
                {(s?.name || '?').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-base font-bold text-white">{s?.name || 'Loading space…'}</h2>
                {s?.verified && <CheckCircle2 className="h-4 w-4 text-indigo-400 shrink-0" />}
              </div>
              {s && (
                <p className="text-xs text-zinc-400">
                  {s.memberCount} members · <span className="capitalize">{s.visibility}</span>
                  {s.category ? ` · ${s.category}` : ''}
                </p>
              )}
              <p className="font-mono text-[10px] text-zinc-600 mt-0.5 truncate">{spaceId}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading && !data ? (
          <div className="py-16 flex items-center justify-center gap-2 text-xs text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading space details…
          </div>
        ) : s && data ? (
          <>
            {/* Stats */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {[
                ['Voice (30d)', `${data.stats.voiceMinutes30d ?? 0}m`],
                ['Msgs (30d)', data.stats.messages30d ?? 0],
                ['Channels', data.stats.channels],
                ['Voice Ch', data.stats.voiceChannels],
                ['Roles', data.stats.roles],
                ['Bans', data.stats.bans],
              ].map(([label, val]) => (
                <div key={String(label)} className="rounded-lg border border-zinc-800 bg-[#101013] p-2.5 text-center">
                  <p className="text-sm font-semibold tabular-nums text-white">{val}</p>
                  <p className="text-[10px] text-zinc-500">{label}</p>
                </div>
              ))}
            </div>

            {data.dailyStats && data.dailyStats.length > 0 && (
              <div className="rounded-xl border border-zinc-800/80 bg-[#101013] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-medium uppercase tracking-wider text-zinc-500">
                  <span>Recent Daily Activity</span>
                  <span className="font-mono text-zinc-400">
                    +{data.stats.joins30d ?? 0} / -{data.stats.leaves30d ?? 0} members
                  </span>
                </div>
                <div className="space-y-1 max-h-36 overflow-y-auto text-[11px] tabular-nums">
                  {[...data.dailyStats].reverse().slice(0, 7).map((d) => (
                    <div key={d.date} className="flex items-center justify-between rounded-md bg-zinc-950/60 px-2.5 py-1">
                      <span className="font-mono text-zinc-400">{d.date}</span>
                      <span className="text-zinc-300">{d.messages} msgs</span>
                      <span className="text-emerald-400">{d.voiceMinutes}m voice</span>
                      <span className="text-zinc-500">{d.activeMembers} active</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Owner & Quick Actions */}
            <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Owner</p>
                  {data.owner ? (
                    <button
                      type="button"
                      onClick={() => onOpenUser(data.owner!.userId)}
                      className="mt-1 inline-flex items-center gap-1.5 text-xs text-indigo-300 hover:underline"
                    >
                      <UserCheck className="h-3.5 w-3.5" /> {data.owner.name || data.owner.username} (@{data.owner.username})
                    </button>
                  ) : (
                    <p className="text-xs text-zinc-400 mt-1 font-mono">{s.ownerId || 'Unknown'}</p>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  <a
                    href={`${WEB_URL}/community/${s.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1.5 text-xs text-zinc-200"
                  >
                    <ExternalLink className="h-3 w-3" /> Open
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.toggleSpaceVerify(s.id, !s.verified);
                      notify(s.verified ? 'Unverified space' : 'Space verified');
                      void load();
                      onChanged();
                    }}
                    className="rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1.5 text-xs text-indigo-300"
                  >
                    {s.verified ? 'Unverify' : 'Verify'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 p-1.5 text-rose-300"
                    title="Delete space"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-zinc-800/70">
                <input
                  value={newOwnerId}
                  onChange={(e) => setNewOwnerId(e.target.value)}
                  placeholder="Transfer ownership → new owner userId"
                  className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-mono text-white outline-none focus:border-amber-500/60"
                />
                <button
                  type="button"
                  disabled={!newOwnerId.trim()}
                  onClick={() => setConfirmTransfer(true)}
                  className="rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 disabled:opacity-40 px-3 py-1.5 text-xs text-amber-300"
                >
                  Transfer
                </button>
              </div>
            </div>

            {/* Invites */}
            <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-3.5 space-y-2">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                <Link2 className="h-3 w-3" /> Invite Links ({data.invites.length})
              </p>
              {data.invites.length === 0 ? (
                <p className="text-xs text-zinc-500">No invite links created.</p>
              ) : (
                <div className="space-y-1.5 max-h-52 overflow-y-auto">
                  {data.invites.map((inv) => (
                    <div
                      key={inv.code}
                      className="flex items-center justify-between gap-2 rounded-xl bg-zinc-900/70 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-white">
                          {inv.code}{' '}
                          {inv.revokedAt && (
                            <span className="ml-1 rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] text-rose-300">
                              Revoked
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-zinc-500">
                          {inv.uses} uses{inv.maxUses ? ` / ${inv.maxUses}` : ''} · created {fmtDate(inv.createdAt)}
                        </p>
                      </div>
                      {!inv.revokedAt && (
                        <button
                          type="button"
                          onClick={async () => {
                            await adminApi.revokeSpaceInvite(s.id, inv.code);
                            notify(`Revoked invite ${inv.code}`);
                            void load();
                          }}
                          className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-1 text-[10px] text-rose-300"
                        >
                          Revoke
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Installed Bots */}
            <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-3.5 space-y-2">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                <Bot className="h-3 w-3" /> Installed Bots ({data.bots.length})
              </p>
              {data.bots.length === 0 ? (
                <p className="text-xs text-zinc-500">No bots installed in this space.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {data.bots.map((b) => (
                    <span
                      key={b.botId}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1 text-[11px] text-zinc-200"
                    >
                      {b.name}
                      {b.disabled && <span className="text-rose-400">(disabled)</span>}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Attributed Signups */}
            <div className="rounded-lg border border-zinc-800/80 bg-[#101013] p-3.5 space-y-2">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                <Users className="h-3 w-3" /> Users Signed Up via This Space ({data.signups.length})
              </p>
              {data.signups.length === 0 ? (
                <p className="text-xs text-zinc-500">No attributed signups recorded yet.</p>
              ) : (
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {data.signups.map((u) => (
                    <button
                      key={u.userId}
                      type="button"
                      onClick={() => onOpenUser(u.userId)}
                      className="w-full flex items-center justify-between rounded-lg bg-zinc-900/60 hover:bg-zinc-900 px-2.5 py-1.5 text-xs"
                    >
                      <span className="text-white">
                        {u.name || u.username} <span className="text-zinc-500">@{u.username}</span>
                      </span>
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {u.platform || 'web'} · {fmtDate(u.createdAt)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : null}
      </aside>

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete space "${s?.name || ''}"?`}
        description="This permanently deletes the space and all its metadata. Type the exact space name to confirm."
        confirmWord={s?.name}
        confirmLabel="Delete Space"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={async () => {
          if (!s) return;
          await adminApi.deleteSpace(s.id);
          notify('Space deleted');
          setConfirmDelete(false);
          onChanged();
          onClose();
        }}
      />

      <ConfirmDialog
        open={confirmTransfer}
        title="Transfer space ownership?"
        description={`This transfers ownership of "${s?.name || ''}" to userId ${newOwnerId.trim()}.`}
        tone="warn"
        confirmLabel="Transfer Owner"
        onCancel={() => setConfirmTransfer(false)}
        onConfirm={async () => {
          if (!s) return;
          await adminApi.transferSpaceOwner(s.id, newOwnerId.trim());
          notify('Ownership transferred');
          setNewOwnerId('');
          setConfirmTransfer(false);
          void load();
          onChanged();
        }}
      />
    </div>
  );
}
