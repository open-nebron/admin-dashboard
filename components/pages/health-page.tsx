'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { adminApi, type SystemHealthResponse } from '@/lib/admin-api';
import { useAdmin } from '@/components/admin-shell';
import { MetricCard, PageHeader, PageLoading } from '@/components/ui-bits';

export function HealthPage() {
  const { notify, refreshTick } = useAdmin();
  const [health, setHealth] = useState<SystemHealthResponse | null>(null);
  const [history, setHistory] = useState<
    Record<string, Array<{ ts: string; ms: number; status: 'healthy' | 'degraded' | 'down' }>>
  >({});

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getSystemHealth();
      setHealth(res);
      const ts = new Date().toLocaleTimeString(undefined, { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setHistory((prev) => {
        const next = { ...prev };
        for (const svc of res.services) {
          const list = next[svc.name] ? [...next[svc.name]] : [];
          list.push({ ts, ms: svc.latencyMs, status: svc.status });
          next[svc.name] = list.slice(-30);
        }
        return next;
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Health check failed', 'err');
    }
  }, [notify]);

  useEffect(() => {
    void load();
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load, refreshTick]);

  if (!health) return <PageLoading />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="System Health"
        description={`Microservice health & latency telemetry · last checked ${new Date(health.checkedAt).toLocaleTimeString()}`}
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricCard label="Redis Status" value={health.redis.status.toUpperCase()} />
        <MetricCard label="Redis Memory" value={health.redis.usedMemoryHuman} />
        <MetricCard label="Redis Keys" value={health.redis.dbSize} />
        <MetricCard label="Redis Clients" value={health.redis.connectedClients} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
        {health.services.map((s) => {
          const hist = history[s.name] || [{ ts: 'now', ms: s.latencyMs, status: s.status }];
          const maxMs = Math.max(20, ...hist.map((h) => h.ms));
          const avgMs = Math.round(hist.reduce((a, h) => a + h.ms, 0) / hist.length);
          const peakMs = Math.max(...hist.map((h) => h.ms));
          return (
            <div key={s.name} className="rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">{s.name}</p>
                  <p className="text-[11px] text-zinc-500 font-mono mt-0.5 tabular-nums">
                    HTTP {s.httpCode ?? '—'} · {s.latencyMs}ms · avg {avgMs}ms · peak {peakMs}ms
                  </p>
                </div>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-medium uppercase border ${
                    s.status === 'healthy'
                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                      : s.status === 'degraded'
                        ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                        : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                  }`}
                >
                  {s.status}
                </span>
              </div>
              <div className="flex items-end gap-[2px] h-12 pt-2 border-t border-zinc-800/60">
                {Array.from({ length: Math.max(0, 30 - hist.length) }).map((_, idx) => (
                  <div key={`pad-${idx}`} className="flex-1 h-1 rounded-sm bg-zinc-800/40" />
                ))}
                {hist.map((pt, idx) => (
                  <div
                    key={`${pt.ts}-${idx}`}
                    title={`${pt.ts}: ${pt.ms}ms`}
                    className={`flex-1 rounded-t-sm ${
                      pt.status === 'down' || pt.ms > 1000
                        ? 'bg-rose-500'
                        : pt.ms >= 500
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{ height: `${Math.max(10, Math.round((pt.ms / maxMs) * 100))}%` }}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
