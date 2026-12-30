'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Bot,
  Database,
  Flag,
  KeyRound,
  Loader2,
  Shield,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import {
  adminApi,
  type AdminRole,
  type BotAbuseItem,
  type ObservabilityResponse,
  type PlatformConfig,
  type RbacResponse,
} from '@/lib/admin-api';
import { ConfirmDialog } from '@/components/confirm-dialog';

type SubTab = 'observability' | 'bots' | 'flags' | 'rbac';

export function OpsPanel({
  notify,
}: {
  notify: (msg: string, tone?: 'ok' | 'err') => void;
}) {
  const [sub, setSub] = useState<SubTab>('observability');
  const [obs, setObs] = useState<ObservabilityResponse | null>(null);
  const [botAbuse, setBotAbuse] = useState<BotAbuseItem[]>([]);
  const [rbac, setRbac] = useState<RbacResponse | null>(null);
  const [cfg, setCfg] = useState<PlatformConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState<BotAbuseItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (sub === 'observability') {
        setObs(await adminApi.getObservability());
      } else if (sub === 'bots') {
        setBotAbuse((await adminApi.getBotAbuse()).bots);
      } else if (sub === 'rbac') {
        setRbac(await adminApi.getRbac());
      } else if (sub === 'flags') {
        setCfg((await adminApi.getConfig()).config);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load ops data', 'err');
    } finally {
      setLoading(false);
    }
  }, [sub, notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const patchConfig = async (
    patch: Partial<{ [K in keyof PlatformConfig]: Partial<PlatformConfig[K]> }>,
    label: string
  ) => {
    try {
      const res = await adminApi.updateConfig(patch);
      setCfg(res.config);
      notify(label);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Update failed', 'err');
    }
  };

  return (
    <div className="space-y-5">
      <div className="inline-flex flex-wrap rounded-xl border border-zinc-800 bg-[#0c0c10] p-1 gap-1">
        {([
          ['observability', 'Observability & Logs', Activity],
          ['bots', 'Bot Abuse & Tokens', Bot],
          ['flags', 'Flags & OS Releases', Flag],
          ['rbac', 'Admin RBAC', Shield],
        ] as const).map(([id, label, Icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSub(id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 ${
              sub === id ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {loading && !obs && sub === 'observability' && (
        <div className="py-12 flex items-center justify-center gap-2 text-xs text-zinc-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading live telemetry…
        </div>
      )}

      {/* OBSERVABILITY */}
      {sub === 'observability' && obs && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
              <p className="text-[11px] text-zinc-400">Admin API Uptime</p>
              <p className="text-xl font-bold text-emerald-400 mt-1">
                {Math.floor(obs.runtime.uptimeSec / 3600)}h {Math.floor((obs.runtime.uptimeSec % 3600) / 60)}m
              </p>
              <p className="text-[10px] text-zinc-500 font-mono">{obs.runtime.nodeVersion}</p>
            </div>
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
              <p className="text-[11px] text-zinc-400">RAM (RSS / Heap)</p>
              <p className="text-xl font-bold text-white mt-1">{obs.runtime.rssMb} MB</p>
              <p className="text-[10px] text-zinc-500 font-mono">heap {obs.runtime.heapUsedMb} MB</p>
            </div>
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
              <p className="text-[11px] text-zinc-400">Redis Memory</p>
              <p className="text-xl font-bold text-white mt-1">{obs.redis.usedMemory || '—'}</p>
              <p className="text-[10px] text-zinc-500 font-mono">peak {obs.redis.peakMemory || '—'}</p>
            </div>
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
              <p className="text-[11px] text-zinc-400">Redis Ops / Clients</p>
              <p className="text-xl font-bold text-indigo-400 mt-1">{obs.redis.opsPerSec || '0'}/s</p>
              <p className="text-[10px] text-zinc-500 font-mono">{obs.redis.connectedClients || '0'} clients</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
              <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-indigo-400" /> MongoDB Database Stats
              </h4>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-zinc-500 border-b border-zinc-800">
                      <th className="py-2 pr-3">DB</th>
                      <th className="py-2 pr-3">Collections</th>
                      <th className="py-2 pr-3">Docs</th>
                      <th className="py-2 pr-3">Data</th>
                      <th className="py-2">Storage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60 font-mono">
                    {obs.databases.map((d) => (
                      <tr key={d.name}>
                        <td className="py-2 pr-3 text-white font-sans font-medium">{d.name}</td>
                        <td className="py-2 pr-3 text-zinc-300">{d.collections}</td>
                        <td className="py-2 pr-3 text-zinc-300">{d.objects.toLocaleString()}</td>
                        <td className="py-2 pr-3 text-indigo-300">{d.dataSizeMb} MB</td>
                        <td className="py-2 text-zinc-400">{d.storageSizeMb} MB</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
              <h4 className="text-xs font-semibold text-white">Live Service Latencies</h4>
              <div className="grid grid-cols-2 gap-2">
                {obs.latencies.map((l) => (
                  <div
                    key={l.name}
                    className="flex items-center justify-between rounded-xl bg-zinc-900/70 px-3 py-2 text-xs"
                  >
                    <span className="text-zinc-200 truncate">{l.name}</span>
                    <span
                      className={`font-mono text-[11px] ${
                        l.status === 'healthy'
                          ? 'text-emerald-400'
                          : l.status === 'degraded'
                            ? 'text-amber-400'
                            : 'text-rose-400'
                      }`}
                    >
                      {l.status === 'down' ? 'DOWN' : `${l.latencyMs}ms`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
            <h4 className="text-xs font-semibold text-white">Recent Bot Error Logs</h4>
            {obs.recentErrors.length === 0 ? (
              <p className="text-xs text-zinc-500">No recent errors logged.</p>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {obs.recentErrors.map((e) => (
                  <div key={e.id} className="rounded-xl border border-rose-500/20 bg-rose-950/15 px-3 py-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-rose-300">{e.source} · {e.action}</span>
                      <span className="text-[10px] text-zinc-500">
                        {e.createdAt ? new Date(e.createdAt).toLocaleString() : '—'}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-300 mt-1 font-mono break-all">{e.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BOT ABUSE */}
      {sub === 'bots' && (
        <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-zinc-500 border-b border-zinc-800">
                <th className="p-3">Bot</th>
                <th className="p-3">Owner</th>
                <th className="p-3">Installs</th>
                <th className="p-3">24h Actions</th>
                <th className="p-3">24h Errors</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Security</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {botAbuse.map((b) => (
                <tr key={b.botId} className="hover:bg-zinc-900/40">
                  <td className="p-3 font-medium text-white">{b.name}</td>
                  <td className="p-3 text-zinc-400">@{b.ownerUsername || 'unknown'}</td>
                  <td className="p-3 font-mono text-zinc-300">{b.installs}</td>
                  <td className="p-3 font-mono text-indigo-300">{b.actions24h}</td>
                  <td className={`p-3 font-mono ${b.errors24h > 0 ? 'text-rose-400 font-semibold' : 'text-zinc-500'}`}>
                    {b.errors24h}
                  </td>
                  <td className="p-3">
                    {b.disabled ? (
                      <span className="rounded bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 text-[10px] text-rose-300">
                        Disabled
                      </span>
                    ) : (
                      <span className="rounded bg-emerald-500/15 border border-emerald-500/30 px-1.5 py-0.5 text-[10px] text-emerald-300">
                        Active
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => setRevokeTarget(b)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1 text-[11px] text-rose-300"
                    >
                      <KeyRound className="h-3 w-3" /> Revoke Token
                    </button>
                  </td>
                </tr>
              ))}
              {botAbuse.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-zinc-500">
                    No bots found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* FEATURE FLAGS & OS RELEASES */}
      {sub === 'flags' && cfg && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
            <h4 className="text-xs font-semibold text-white">Live Platform Kill-Switches & Feature Flags</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {([
                ['Maintenance Mode', cfg.platform.maintenanceMode, () => patchConfig({ platform: { maintenanceMode: !cfg.platform.maintenanceMode } }, 'Updated maintenance mode'), true],
                ['Registration Enabled', cfg.platform.registrationEnabled, () => patchConfig({ platform: { registrationEnabled: !cfg.platform.registrationEnabled } }, 'Updated registration flag'), false],
                ['Open Communities', cfg.platform.openCommunitiesEnabled, () => patchConfig({ platform: { openCommunitiesEnabled: !cfg.platform.openCommunitiesEnabled } }, 'Updated open communities'), false],
                ['Voice Enabled', cfg.voice.voiceEnabled, () => patchConfig({ voice: { voiceEnabled: !cfg.voice.voiceEnabled } }, 'Updated voice flag'), false],
                ['Uploads Enabled', cfg.uploads.uploadsEnabled, () => patchConfig({ uploads: { uploadsEnabled: !cfg.uploads.uploadsEnabled } }, 'Updated uploads flag'), false],
                ['E2E-Only Chat Mode', cfg.chat.allowE2eOnlyMode, () => patchConfig({ chat: { allowE2eOnlyMode: !cfg.chat.allowE2eOnlyMode } }, 'Updated E2E chat flag'), false],
              ] as const).map(([label, enabled, toggle, isDanger]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => void toggle()}
                  className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/70 hover:bg-zinc-900 px-3.5 py-2.5 text-xs"
                >
                  <span className="text-zinc-200">{label}</span>
                  {enabled ? (
                    <ToggleRight className={`h-5 w-5 ${isDanger ? 'text-rose-400' : 'text-emerald-400'}`} />
                  ) : (
                    <ToggleLeft className="h-5 w-5 text-zinc-600" />
                  )}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
            <h4 className="text-xs font-semibold text-white">Per-OS Update Control Matrix</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-zinc-500 border-b border-zinc-800">
                    <th className="py-2 pr-3">Platform</th>
                    <th className="py-2 pr-3">Latest</th>
                    <th className="py-2 pr-3">Min Supported</th>
                    <th className="py-2 pr-3">Mode</th>
                    <th className="py-2">Active</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {([
                    ['Mobile (Android / iOS)', 'mobileUpdate', cfg.mobileUpdate],
                    ['Desktop (Global)', 'desktopUpdate', cfg.desktopUpdate],
                    ['Windows Override', 'desktopWindows', cfg.desktopWindows],
                    ['Linux Override', 'desktopLinux', cfg.desktopLinux],
                    ['macOS Override', 'desktopMacos', cfg.desktopMacos],
                  ] as const).map(([label, key, obj]) => (
                    <tr key={key}>
                      <td className="py-2.5 pr-3 text-white font-medium">{label}</td>
                      <td className="py-2.5 pr-3 font-mono text-indigo-300">{obj.latestVersion || '—'}</td>
                      <td className="py-2.5 pr-3 font-mono text-zinc-400">{obj.minSupportedVersion || '—'}</td>
                      <td className="py-2.5 pr-3">
                        <select
                          value={obj.mode}
                          onChange={(e) =>
                            void patchConfig({ [key]: { mode: e.target.value as 'none' | 'optional' | 'force' } }, `Updated ${label} mode`)
                          }
                          className="rounded-lg border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-200 outline-none"
                        >
                          <option value="none">none</option>
                          <option value="optional">optional</option>
                          <option value="force">force</option>
                        </select>
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => void patchConfig({ [key]: { enabled: !obj.enabled } }, `Toggled ${label}`)}
                          className={`rounded-lg px-2 py-1 text-[10px] font-semibold uppercase ${
                            obj.enabled
                              ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                              : 'bg-zinc-900 border border-zinc-800 text-zinc-500'
                          }`}
                        >
                          {obj.enabled ? 'ON' : 'OFF'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-zinc-500">Edit URLs, release notes & detailed fields inside the Platform Config tab.</p>
          </div>
        </div>
      )}

      {/* RBAC */}
      {sub === 'rbac' && rbac && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {rbac.roles.map((r) => (
              <div key={r.id} className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4 space-y-1">
                <p className="text-xs font-semibold text-white">{r.label}</p>
                <p className="font-mono text-[10px] text-indigo-400">{r.id}</p>
                <p className="text-[11px] text-zinc-400 pt-1">{r.description}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-zinc-500 border-b border-zinc-800">
                  <th className="p-3">Admin</th>
                  <th className="p-3">Source</th>
                  <th className="p-3 text-right">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {rbac.admins.map((a) => (
                  <tr key={a.userId}>
                    <td className="p-3">
                      <p className="font-medium text-white">{a.name || a.username}</p>
                      <p className="text-[11px] text-zinc-500">@{a.username}</p>
                    </td>
                    <td className="p-3">
                      {a.isEnvOwner ? (
                        <span className="rounded bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] text-amber-300">
                          ENV Owner
                        </span>
                      ) : (
                        <span className="text-zinc-500">DB Admin</span>
                      )}
                    </td>
                    <td className="p-3 text-right">
                      <select
                        disabled={a.isEnvOwner}
                        value={a.role}
                        onChange={async (e) => {
                          const role = e.target.value as AdminRole;
                          await adminApi.updateAdminRole(a.userId, role);
                          notify(`Updated @${a.username} → ${role}`);
                          void load();
                        }}
                        className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-200 outline-none disabled:opacity-50"
                      >
                        {rbac.roles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.label}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title={`Revoke token for "${revokeTarget?.name || ''}"?`}
        description="This immediately invalidates the bot token hash and disconnects the bot until its owner regenerates a new token."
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
