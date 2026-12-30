'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  Clock,
  Gem,
  Layers,
  Link2,
  Loader2,
  LogOut,
  MessageSquarePlus,
  Shield,
  Smartphone,
  X,
} from 'lucide-react';
import { adminApi, type UserDetailResponse } from '@/lib/admin-api';
import { ConfirmDialog } from '@/components/confirm-dialog';

function fmtDate(iso?: string | null) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

export function UserInspector({
  userId,
  onClose,
  onChanged,
  onOpenSpace,
  notify,
}: {
  userId: string | null;
  onClose: () => void;
  onChanged: () => void;
  onOpenSpace: (spaceId: string) => void;
  notify: (msg: string, tone?: 'ok' | 'err') => void;
}) {
  const [data, setData] = useState<UserDetailResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [suspendHours, setSuspendHours] = useState('24');
  const [suspendReason, setSuspendReason] = useState('');
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmWord?: string;
    run: () => Promise<void>;
  } | null>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      setData(await adminApi.getUserDetail(userId));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load user', 'err');
    } finally {
      setLoading(false);
    }
  }, [userId, notify]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!userId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [userId, onClose]);

  if (!userId) return null;

  const u = data?.user;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]" onClick={onClose}>
      <aside
        className="w-full max-w-xl h-full overflow-y-auto border-l border-zinc-800 bg-[#09090d] p-5 space-y-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-zinc-800/80 pb-4">
          <div className="flex items-center gap-3 min-w-0">
            {u?.avatarUrl ? (
              <img src={u.avatarUrl} alt="" className="h-12 w-12 rounded-full object-cover border border-zinc-800 shrink-0" />
            ) : (
              <div className="h-12 w-12 rounded-full bg-zinc-800 flex items-center justify-center text-sm font-semibold text-zinc-300 shrink-0">
                {(u?.name || u?.username || '?').slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-base font-bold text-white">
                  {u ? u.name || u.username : 'Loading user…'}
                </h2>
                {u?.verified && <CheckCircle2 className="h-4 w-4 text-indigo-400 shrink-0" />}
                {u?.isAdmin && (
                  <span className="rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] text-amber-300">
                    {u.adminRole || 'admin'}
                  </span>
                )}
              </div>
              {u && (
                <p className="text-xs text-zinc-400 truncate">
                  @{u.username} {u.email ? `· ${u.email}` : ''}
                </p>
              )}
              <p className="font-mono text-[10px] text-zinc-600 mt-0.5 truncate">{userId}</p>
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
            <Loader2 className="h-4 w-4 animate-spin" /> Loading 360° profile…
          </div>
        ) : u && data ? (
          <>
            {/* Status badges */}
            <div className="flex flex-wrap gap-1.5">
              {u.isBanned && (
                <span className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-1 text-[11px] text-rose-300">
                  Banned{u.banReason ? `: ${u.banReason}` : ''}
                </span>
              )}
              {u.suspendedUntil && new Date(u.suspendedUntil) > new Date() && (
                <span className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2 py-1 text-[11px] text-amber-300">
                  Suspended until {fmtDate(u.suspendedUntil)}
                </span>
              )}
              {data.subscription && (
                <span className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2 py-1 text-[11px] text-indigo-300">
                  <Gem className="h-3 w-3" /> {data.subscription.planId}
                  {data.subscription.expiresAt ? ` · exp ${fmtDate(data.subscription.expiresAt)}` : ''}
                </span>
              )}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-4 gap-2">
              {[
                ['Posts', data.stats.posts],
                ['Reels', data.stats.reels],
                ['Stories', data.stats.stories],
                ['Spaces', data.stats.spaces],
              ].map(([label, val]) => (
                <div key={String(label)} className="rounded-xl border border-zinc-800 bg-[#0c0c10] p-3 text-center">
                  <p className="text-lg font-bold text-white">{val}</p>
                  <p className="text-[10px] text-zinc-500">{label}</p>
                </div>
              ))}
            </div>

            {/* Quick actions */}
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-3.5 space-y-2.5">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Quick Actions</p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await adminApi.toggleUserVerify(u.userId, !u.verified);
                    notify(u.verified ? 'Verification removed' : 'User verified');
                    void load();
                    onChanged();
                  }}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs text-indigo-300"
                >
                  {u.verified ? 'Unverify' : 'Verify'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await adminApi.toggleUserAdmin(u.userId, !u.isAdmin);
                    notify(u.isAdmin ? 'Admin removed' : 'Granted admin');
                    void load();
                    onChanged();
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs text-amber-300"
                >
                  <Shield className="h-3 w-3" /> {u.isAdmin ? 'Revoke Admin' : 'Make Admin'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      title: 'Sign out all devices?',
                      description: `This revokes all ${data.sessions.length} active sessions for @${u.username}.`,
                      run: async () => {
                        const r = await adminApi.revokeUserSessions(u.userId);
                        notify(`Revoked ${r.revoked} sessions`);
                        setConfirmState(null);
                        void load();
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200"
                >
                  <LogOut className="h-3 w-3" /> Force Sign-Out ({data.sessions.length})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmState({
                      title: u.isBanned ? `Unban @${u.username}?` : `Ban @${u.username}?`,
                      description: u.isBanned
                        ? 'This restores the account immediately.'
                        : 'The user will lose access to Nebron immediately.',
                      confirmWord: u.isBanned ? undefined : u.username,
                      run: async () => {
                        await adminApi.toggleUserBan(u.userId, !u.isBanned, u.isBanned ? undefined : 'Admin ban');
                        notify(u.isBanned ? 'User unbanned' : 'User banned');
                        setConfirmState(null);
                        void load();
                        onChanged();
                      },
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-3 py-1.5 text-xs text-rose-300"
                >
                  <Ban className="h-3 w-3" /> {u.isBanned ? 'Unban' : 'Ban User'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await adminApi.grantSubscription({
                      userId: u.userId,
                      planId: 'crystel',
                      billingCycle: 'monthly',
                      durationDays: 30,
                      note: 'Granted via User 360° Inspector',
                    });
                    notify('Granted 30d Crystel plan');
                    void load();
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 px-3 py-1.5 text-xs text-indigo-300"
                >
                  <Gem className="h-3 w-3" /> Grant 30d Crystel
                </button>
              </div>
            </div>

            {/* Temporary Suspension */}
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-3.5 space-y-2.5">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                <Clock className="h-3 w-3" /> Temporary Timeout / Suspension
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <select
                  value={suspendHours}
                  onChange={(e) => setSuspendHours(e.target.value)}
                  className="rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 outline-none"
                >
                  <option value="1">1 hour</option>
                  <option value="24">24 hours</option>
                  <option value="72">3 days</option>
                  <option value="168">7 days</option>
                  <option value="720">30 days</option>
                </select>
                <input
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="Reason (optional)"
                  className="sm:col-span-2 rounded-xl border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await adminApi.suspendUser(u.userId, Number(suspendHours), suspendReason || undefined);
                    notify(`Suspended @${u.username} for ${suspendHours}h`);
                    setSuspendReason('');
                    void load();
                    onChanged();
                  }}
                  className="rounded-xl border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1.5 text-xs text-amber-300"
                >
                  Apply Timeout
                </button>
                {u.suspendedUntil && (
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.suspendUser(u.userId, null);
                      notify('Timeout cleared');
                      void load();
                      onChanged();
                    }}
                    className="rounded-xl border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-3 py-1.5 text-xs text-zinc-300"
                  >
                    Clear Timeout
                  </button>
                )}
              </div>
            </div>

            {/* Attribution */}
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-3.5 space-y-2 text-xs">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Signup Attribution</p>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <span className="text-zinc-500">Platform</span>
                  <p className="text-white capitalize">{(u.signupPlatform || 'unknown').replace(/_/g, ' ')}</p>
                </div>
                <div>
                  <span className="text-zinc-500">Joined</span>
                  <p className="text-white">{fmtDate(u.createdAt)}</p>
                </div>
                <div>
                  <span className="text-zinc-500">Space Invite</span>
                  <p className="text-emerald-400 truncate">
                    {u.signupSpaceName || u.signupSpaceId || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-zinc-500">Invite Code / Referrer</span>
                  <p className="text-zinc-200 font-mono truncate">
                    {u.signupInviteCode || u.signupReferrer || '—'}
                  </p>
                </div>
              </div>
            </div>

            {/* Connected Accounts */}
            {u.connectedAccounts.length > 0 && (
              <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-3.5 space-y-2">
                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                  <Link2 className="h-3 w-3" /> Connected Social Accounts
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {u.connectedAccounts.map((acc, idx) => (
                    <span
                      key={`${acc.provider}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1 text-[11px] text-zinc-200"
                    >
                      <span className="capitalize text-indigo-300">{acc.provider || 'account'}</span>
                      <span>{acc.username || acc.displayName || 'linked'}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Spaces */}
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-3.5 space-y-2">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                <Layers className="h-3 w-3" /> Spaces ({data.spaces.length})
              </p>
              {data.spaces.length === 0 ? (
                <p className="text-xs text-zinc-500">Not a member of any spaces.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {data.spaces.map((s) => (
                    <button
                      key={s.spaceId}
                      type="button"
                      onClick={() => onOpenSpace(s.spaceId)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 hover:border-indigo-500/40 px-2.5 py-1 text-[11px] text-zinc-200"
                    >
                      <span className="truncate max-w-[140px]">{s.name}</span>
                      <span className="text-zinc-500">{s.memberCount}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Active Sessions */}
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-3.5 space-y-2">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                <Smartphone className="h-3 w-3" /> Active Sessions ({data.sessions.length})
              </p>
              {data.sessions.length === 0 ? (
                <p className="text-xs text-zinc-500">No active sessions.</p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {data.sessions.map((s) => (
                    <div key={s.id} className="rounded-lg bg-zinc-900/70 px-2.5 py-1.5 text-[11px]">
                      <p className="truncate text-zinc-200">{s.userAgent || 'Unknown device'}</p>
                      <p className="text-[10px] text-zinc-500 font-mono">
                        {s.ip || 'no IP'} · active {fmtDate(s.lastUsedAt || s.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Internal Admin Notes */}
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-3.5 space-y-2.5">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                <MessageSquarePlus className="h-3 w-3" /> Internal Admin Notes
              </p>
              <div className="flex gap-2">
                <input
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  onKeyDown={async (e) => {
                    if (e.key === 'Enter' && noteText.trim()) {
                      const res = await adminApi.addUserNote(u.userId, noteText.trim());
                      setData((prev) => (prev ? { ...prev, notes: [res.note, ...prev.notes] } : prev));
                      setNoteText('');
                      notify('Note saved');
                    }
                  }}
                  placeholder="Add an internal note (staff only)…"
                  className="flex-1 rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white outline-none focus:border-indigo-500"
                />
                <button
                  type="button"
                  disabled={!noteText.trim()}
                  onClick={async () => {
                    const res = await adminApi.addUserNote(u.userId, noteText.trim());
                    setData((prev) => (prev ? { ...prev, notes: [res.note, ...prev.notes] } : prev));
                    setNoteText('');
                    notify('Note saved');
                  }}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Save
                </button>
              </div>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {data.notes.map((n) => (
                  <div key={n.id} className="rounded-xl border border-zinc-800/70 bg-zinc-950/60 px-3 py-2 text-xs">
                    <p className="text-zinc-200">{n.text}</p>
                    <p className="text-[10px] text-zinc-500 mt-1">
                      @{n.authorUsername} · {fmtDate(n.createdAt)}
                    </p>
                  </div>
                ))}
                {data.notes.length === 0 && <p className="text-[11px] text-zinc-500">No internal notes yet.</p>}
              </div>
            </div>
          </>
        ) : null}
      </aside>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmWord={confirmState?.confirmWord}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => confirmState?.run()}
      />
    </div>
  );
}
