'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, KeyRound } from 'lucide-react';
import { adminApi, type BotAbuseItem } from '@/lib/admin-api';
import { useAdmin } from '@/components/admin-shell';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Avatar, MetricCard, PageHeader, PageLoading } from '@/components/ui-bits';

export function BotsPage() {
  const { notify, openUser, refreshTick } = useAdmin();
  const [bots, setBots] = useState<BotAbuseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [revokeTarget, setRevokeTarget] = useState<BotAbuseItem | null>(null);

  const load = useCallback(async () => {
    try {
      setBots((await adminApi.getBotAbuse()).bots);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load bots', 'err');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void load();
  }, [load, refreshTick]);

  const totalInstalls = bots.reduce((a, b) => a + b.installs, 0);
  const totalActions = bots.reduce((a, b) => a + b.actions24h, 0);
  const totalErrors = bots.reduce((a, b) => a + b.errors24h, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bots & Apps"
        description="Bot verification, enable/disable controls, 24h action & error rates, and instant token revocation."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricCard label="Total Bots" value={bots.length} sub={`${bots.filter((b) => b.verified).length} verified`} />
        <MetricCard label="Total Installs" value={totalInstalls} />
        <MetricCard label="Actions (24h)" value={totalActions} />
        <MetricCard label="Errors (24h)" value={totalErrors} />
      </div>

      {selected.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs">
          <span className="font-medium text-white">{selected.length} bots selected</span>
          <div className="flex items-center gap-1.5">
            {(['verify', 'unverify', 'disable', 'enable'] as const).map((act) => (
              <button
                key={act}
                type="button"
                onClick={async () => {
                  const r = await adminApi.bulkAction({ resource: 'bots', action: act, ids: selected });
                  notify(`Bulk ${act}: updated ${r.affected} bots`);
                  setSelected([]);
                  void load();
                }}
                className="rounded border border-zinc-700 bg-zinc-950 hover:bg-zinc-800 px-2.5 py-1 text-[11px] capitalize text-zinc-200"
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
                    checked={bots.length > 0 && selected.length === bots.length}
                    onChange={(e) => setSelected(e.target.checked ? bots.map((b) => b.botId) : [])}
                  />
                </th>
                <th className="p-3 font-medium">Bot</th>
                <th className="p-3 font-medium">Owner</th>
                <th className="p-3 font-medium">Installs</th>
                <th className="p-3 font-medium">24h Actions</th>
                <th className="p-3 font-medium">24h Errors</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {bots.map((b) => (
                <tr key={b.botId} className="hover:bg-zinc-900/40">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      checked={selected.includes(b.botId)}
                      onChange={(e) =>
                        setSelected((prev) => (e.target.checked ? [...prev, b.botId] : prev.filter((id) => id !== b.botId)))
                      }
                    />
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={b.avatarUrl} name={b.name} size="md" />
                      <span className="font-medium text-white flex items-center gap-1">
                        {b.name}
                        {b.verified && <CheckCircle2 className="h-3 w-3 text-zinc-300" />}
                      </span>
                    </div>
                  </td>
                  <td className="p-3">
                    {b.ownerId ? (
                      <button type="button" onClick={() => openUser(b.ownerId!)} className="text-zinc-300 hover:underline">
                        @{b.ownerUsername || b.ownerId.slice(0, 8)}
                      </button>
                    ) : (
                      <span className="text-zinc-600">—</span>
                    )}
                  </td>
                  <td className="p-3 tabular-nums text-zinc-300">{b.installs}</td>
                  <td className="p-3 tabular-nums font-mono text-zinc-300">{b.actions24h}</td>
                  <td className={`p-3 tabular-nums font-mono ${b.errors24h > 0 ? 'text-rose-400 font-semibold' : 'text-zinc-500'}`}>
                    {b.errors24h}
                  </td>
                  <td className="p-3">
                    {b.disabled ? (
                      <span className="rounded bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 text-[10px] text-rose-300">Disabled</span>
                    ) : (
                      <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] text-emerald-300">Active</span>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await adminApi.toggleBotVerify(b.botId, !b.verified);
                          notify(b.verified ? 'Bot unverified' : 'Bot verified');
                          void load();
                        }}
                        className="rounded border border-zinc-800 hover:bg-zinc-800 px-2 py-1 text-[11px] text-zinc-300"
                      >
                        {b.verified ? 'Unverify' : 'Verify'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await adminApi.toggleBotDisable(b.botId, !b.disabled);
                          notify(b.disabled ? 'Bot enabled' : 'Bot disabled');
                          void load();
                        }}
                        className="rounded border border-zinc-800 hover:bg-zinc-800 px-2 py-1 text-[11px] text-zinc-300"
                      >
                        {b.disabled ? 'Enable' : 'Disable'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRevokeTarget(b)}
                        className="rounded border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-2 py-1 text-[11px] text-rose-300 inline-flex items-center gap-1"
                      >
                        <KeyRound className="h-3 w-3" /> Revoke
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {bots.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-zinc-500">
                    No bots registered.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title={`Revoke token for "${revokeTarget?.name || ''}"?`}
        description="Immediately invalidates the bot's token hash until its owner regenerates it."
        confirmWord={revokeTarget?.name}
        confirmLabel="Revoke Token"
        onCancel={() => setRevokeTarget(null)}
        onConfirm={async () => {
          if (!revokeTarget) return;
          await adminApi.revokeBotToken(revokeTarget.botId);
          notify(`Revoked token for ${revokeTarget.name}`);
          setRevokeTarget(null);
          void load();
        }}
      />
    </div>
  );
}
