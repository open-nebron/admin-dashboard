'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Ban, CheckCircle2, Download, Search } from 'lucide-react';
import { adminApi, type ManagedUser } from '@/lib/admin-api';
import { useAdmin } from '@/components/admin-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Avatar, formatDate, MetricCard, PageHeader, PageLoading } from '@/components/ui-bits';

export function UsersPage() {
  const { notify, openUser, refreshTick } = useAdmin();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [total, setTotal] = useState(0);
  const [acqSummary, setAcqSummary] = useState<{
    byPlatform?: Array<{ platform: string; count: number }>;
    bySpace?: Array<{ spaceId: string; spaceName: string; count: number }>;
  } | null>(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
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
      const res = await adminApi.getUsers({ q, filter });
      setUsers(res.users);
      setTotal(res.total);
      setAcqSummary((res as { acquisitionSummary?: typeof acqSummary }).acquisitionSummary || null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load users', 'err');
    } finally {
      setLoading(false);
    }
  }, [q, filter, notify]);

  useEffect(() => {
    void load();
  }, [load, refreshTick]);

  const verifiedCount = users.filter((u) => u.verified).length;
  const bannedCount = users.filter((u) => u.isBanned).length;
  const adminCount = users.filter((u) => u.isAdmin).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Users"
        description="Search accounts, review signup attribution, bulk moderate, or open the 360° Inspector."
        actions={
          <button
            type="button"
            onClick={() => adminApi.downloadCsv('users').catch(() => notify('Export failed', 'err'))}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        }
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricCard label="Matching Users" value={total} />
        <MetricCard label="Verified (Page)" value={verifiedCount} />
        <MetricCard label="Admins (Page)" value={adminCount} />
        <MetricCard label="Banned (Page)" value={bannedCount} />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-zinc-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search name, @username, or userId…"
            className="w-full rounded-md border border-zinc-800 bg-[#101013] pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
          />
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="rounded-md border border-zinc-800 bg-[#101013] px-3 py-1.5 text-xs text-zinc-200 outline-none"
        >
          <option value="all">All Users</option>
          <option value="verified">Verified</option>
          <option value="banned">Banned</option>
          <option value="private">Private</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      {acqSummary && ((acqSummary.byPlatform?.length ?? 0) > 0 || (acqSummary.bySpace?.length ?? 0) > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
          <div className="rounded-lg border border-zinc-800/80 bg-[#101013] px-3.5 py-2.5 flex flex-wrap items-center gap-2">
            <span className="text-zinc-500 font-medium">Platforms:</span>
            {(acqSummary.byPlatform || []).map((p) => (
              <span key={p.platform} className="rounded bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-zinc-300 capitalize">
                {p.platform.replace(/_/g, ' ')} <strong className="text-white tabular-nums">{p.count}</strong>
              </span>
            ))}
          </div>
          <div className="rounded-lg border border-zinc-800/80 bg-[#101013] px-3.5 py-2.5 flex flex-wrap items-center gap-2">
            <span className="text-zinc-500 font-medium">Space Signups:</span>
            {(acqSummary.bySpace || []).length > 0 ? (
              (acqSummary.bySpace || []).map((s) => (
                <span key={s.spaceId} className="rounded bg-zinc-900 border border-zinc-800 px-2 py-0.5 text-zinc-300">
                  {s.spaceName} <strong className="text-emerald-400 tabular-nums">{s.count}</strong>
                </span>
              ))
            ) : (
              <span className="text-zinc-600">None yet</span>
            )}
          </div>
        </div>
      )}

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs">
          <span className="font-medium text-white">{selected.length} selected</span>
          <div className="flex items-center gap-1.5">
            {(['verify', 'unverify', 'ban', 'unban'] as const).map((act) => (
              <button
                key={act}
                type="button"
                onClick={() => {
                  const run = async () => {
                    const r = await adminApi.bulkAction({ resource: 'users', action: act, ids: selected });
                    notify(`Bulk ${act}: updated ${r.affected} users`);
                    setSelected([]);
                    setConfirmState(null);
                    void load();
                  };
                  if (act === 'ban') {
                    setConfirmState({
                      title: `Ban ${selected.length} users?`,
                      description: 'Selected accounts will lose access immediately.',
                      confirmWord: 'BAN',
                      confirmLabel: 'Ban Selected',
                      run,
                    });
                  } else {
                    void run();
                  }
                }}
                className={`rounded border px-2.5 py-1 text-[11px] capitalize ${
                  act === 'ban'
                    ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                    : 'border-zinc-700 bg-zinc-950 hover:bg-zinc-800 text-zinc-200'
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
                    checked={users.length > 0 && selected.length === users.length}
                    onChange={(e) => setSelected(e.target.checked ? users.map((u) => u.userId) : [])}
                  />
                </th>
                <th className="p-3 font-medium">User</th>
                <th className="p-3 font-medium">Source / Space</th>
                <th className="p-3 font-medium">Followers</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Joined</th>
                <th className="p-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {users.map((u) => {
                const raw = u as unknown as {
                  signupPlatform?: string;
                  signupSpaceName?: string;
                  signupSpaceId?: string;
                  signupInviteCode?: string;
                };
                return (
                  <tr key={u.userId} className="hover:bg-zinc-900/40">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selected.includes(u.userId)}
                        onChange={(e) =>
                          setSelected((prev) =>
                            e.target.checked ? [...prev, u.userId] : prev.filter((id) => id !== u.userId)
                          )
                        }
                      />
                    </td>
                    <td className="p-3">
                      <button type="button" onClick={() => openUser(u.userId)} className="flex items-center gap-2.5 text-left group">
                        <Avatar src={u.avatarUrl} name={u.name || u.username} size="md" />
                        <div>
                          <p className="font-medium text-white group-hover:underline flex items-center gap-1">
                            {u.name || u.username}
                            {u.verified && <CheckCircle2 className="h-3 w-3 text-zinc-300" />}
                          </p>
                          <p className="text-[11px] text-zinc-500">@{u.username}</p>
                        </div>
                      </button>
                    </td>
                    <td className="p-3">
                      <span className="text-[11px] text-zinc-300 capitalize">
                        {(raw.signupPlatform || 'unknown').replace(/_/g, ' ')}
                      </span>
                      {(raw.signupSpaceName || raw.signupSpaceId) && (
                        <p className="text-[10px] text-emerald-400 truncate max-w-[160px]">
                          {raw.signupSpaceName || raw.signupSpaceId}
                        </p>
                      )}
                    </td>
                    <td className="p-3 tabular-nums text-zinc-300">{u.followerCount}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap gap-1">
                        {u.isAdmin && <span className="rounded bg-zinc-800 border border-zinc-700 px-1.5 py-0.5 text-[10px] text-amber-300">Admin</span>}
                        {u.isBanned && <span className="rounded bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 text-[10px] text-rose-300">Banned</span>}
                        {u.isPrivate && <span className="rounded bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">Private</span>}
                        {!u.isAdmin && !u.isBanned && !u.isPrivate && <span className="text-[11px] text-zinc-500">Active</span>}
                      </div>
                    </td>
                    <td className="p-3 text-zinc-500 whitespace-nowrap">{formatDate(u.createdAt)}</td>
                    <td className="p-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminApi.toggleUserVerify(u.userId, !u.verified);
                            notify(u.verified ? 'Removed verification' : 'User verified');
                            void load();
                          }}
                          className="rounded border border-zinc-800 hover:bg-zinc-800 px-2 py-1 text-[11px] text-zinc-300"
                        >
                          {u.verified ? 'Unverify' : 'Verify'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: u.isBanned ? `Unban @${u.username}?` : `Ban @${u.username}?`,
                              description: u.isBanned ? 'Restores account access.' : 'Immediately blocks account access.',
                              confirmWord: u.isBanned ? undefined : u.username,
                              confirmLabel: u.isBanned ? 'Unban' : 'Ban User',
                              run: async () => {
                                await adminApi.toggleUserBan(u.userId, !u.isBanned, u.isBanned ? undefined : 'Admin ban');
                                notify(u.isBanned ? 'User unbanned' : 'User banned');
                                setConfirmState(null);
                                void load();
                              },
                            })
                          }
                          className="rounded border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-2 py-1 text-[11px] text-rose-300 inline-flex items-center gap-1"
                        >
                          <Ban className="h-3 w-3" /> {u.isBanned ? 'Unban' : 'Ban'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {users.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-zinc-500">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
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
