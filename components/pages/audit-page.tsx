'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, Search, X } from 'lucide-react';
import { adminApi, type AuditLogItem } from '@/lib/admin-api';
import { useAdmin } from '@/components/admin-shell';
import { formatDate, PageHeader, PageLoading } from '@/components/ui-bits';

export function AuditPage() {
  const { notify, refreshTick } = useAdmin();
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [q, setQ] = useState('');
  const [actor, setActor] = useState('');
  const [targetType, setTargetType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<AuditLogItem | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.searchAuditLogs({
        q: q || undefined,
        actor: actor || undefined,
        targetType,
      });
      setLogs(res.logs);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load audit logs', 'err');
    } finally {
      setLoading(false);
    }
  }, [q, actor, targetType, notify]);

  useEffect(() => {
    void load();
  }, [load, refreshTick]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit Logs"
        description="Searchable log of every administrative action with full JSON payload inspection."
        actions={
          <button
            type="button"
            onClick={() => adminApi.downloadCsv('audit-logs').catch(() => notify('Export failed', 'err'))}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-zinc-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter action, target ID, or admin…"
            className="w-full rounded-md border border-zinc-800 bg-[#101013] pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
          />
        </div>
        <input
          value={actor}
          onChange={(e) => setActor(e.target.value)}
          placeholder="Actor username…"
          className="w-40 rounded-md border border-zinc-800 bg-[#101013] px-3 py-1.5 text-xs text-white outline-none"
        />
        <select
          value={targetType}
          onChange={(e) => setTargetType(e.target.value)}
          className="rounded-md border border-zinc-800 bg-[#101013] px-3 py-1.5 text-xs text-zinc-200 outline-none"
        >
          <option value="all">All Targets</option>
          <option value="user">user</option>
          <option value="space">space</option>
          <option value="bot">bot</option>
          <option value="report">report</option>
          <option value="announcement">announcement</option>
          <option value="config">config</option>
          <option value="hashtag">hashtag</option>
        </select>
      </div>

      {loading ? (
        <PageLoading />
      ) : (
        <div className="rounded-lg border border-zinc-800/80 bg-[#101013] overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-zinc-500 border-b border-zinc-800 bg-zinc-950/50">
                <th className="p-3 font-medium">Time</th>
                <th className="p-3 font-medium">Admin</th>
                <th className="p-3 font-medium">Action</th>
                <th className="p-3 font-medium">Target</th>
                <th className="p-3 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {logs.map((l) => (
                <tr key={l.id} onClick={() => setSelected(l)} className="hover:bg-zinc-900/40 cursor-pointer">
                  <td className="p-3 text-zinc-500 whitespace-nowrap">{formatDate(l.createdAt)}</td>
                  <td className="p-3 text-white font-medium">@{l.actorUsername}</td>
                  <td className="p-3">
                    <span className="rounded bg-zinc-900 border border-zinc-700/80 px-1.5 py-0.5 font-mono text-[10px] text-zinc-200">
                      {l.action}
                    </span>
                  </td>
                  <td className="p-3 font-mono text-[11px] text-zinc-400">{l.targetType}:{l.targetId}</td>
                  <td className="p-3 font-mono text-[10px] text-zinc-500 max-w-xs truncate">
                    {Object.keys(l.details || {}).length ? JSON.stringify(l.details) : '—'}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-zinc-500">
                    No audit logs recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={() => setSelected(null)}>
          <aside className="w-full max-w-lg h-full overflow-y-auto border-l border-zinc-800 bg-[#0b0b0e] p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-white font-mono">{selected.action}</h3>
                <p className="text-xs text-zinc-500 mt-0.5">@{selected.actorUsername} · {formatDate(selected.createdAt)}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="rounded p-1 text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg bg-[#101013] border border-zinc-800 p-3">
                <p className="text-[10px] text-zinc-500 uppercase">Target</p>
                <p className="font-mono text-white mt-1 break-all">{selected.targetType}:{selected.targetId}</p>
              </div>
              <div className="rounded-lg bg-[#101013] border border-zinc-800 p-3">
                <p className="text-[10px] text-zinc-500 uppercase">IP</p>
                <p className="font-mono text-white mt-1">{selected.ip || '—'}</p>
              </div>
            </div>
            <div className="rounded-lg bg-[#101013] border border-zinc-800 p-3 space-y-2">
              <p className="text-[10px] font-medium text-zinc-500 uppercase">Payload (JSON)</p>
              <pre className="text-[11px] font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap break-all">
                {JSON.stringify(selected.details ?? {}, null, 2)}
              </pre>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
