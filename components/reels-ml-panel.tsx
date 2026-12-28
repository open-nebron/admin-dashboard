'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Brain,
  CheckCircle2,
  Clock,
  Cpu,
  FastForward,
  Loader2,
  RefreshCw,
  Repeat,
  Sparkles,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminApi, type ReelsMlResponse } from '@/lib/admin-api';

const PIE_COLORS = ['#8b5cf6', '#334155'];
const INTERACTION_COLORS = ['#38bdf8', '#8b5cf6', '#10b981', '#f59e0b', '#f43f5e', '#6366f1'];

export function ReelsMlPanel({ notify }: { notify: (msg: string, tone?: 'ok' | 'err') => void }) {
  const [days, setDays] = useState<7 | 14 | 30>(14);
  const [data, setData] = useState<ReelsMlResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [backfilling, setBackfilling] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getReelsMl(days);
      setData(res);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load Reels ML metrics', 'err');
    } finally {
      setLoading(false);
    }
  }, [days, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleBackfill = async () => {
    setBackfilling(true);
    try {
      const res = await adminApi.backfillReelsEmbeddings();
      notify(`Embeddings updated: ${res.computed} computed, ${res.skipped} skipped`);
      await load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Backfill failed', 'err');
    } finally {
      setBackfilling(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-24 text-zinc-400">
        <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading Reels ML telemetry...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center text-sm text-zinc-400">
        Unable to load Reels ML data.{' '}
        <button onClick={load} className="text-sky-400 underline ml-1">
          Retry
        </button>
      </div>
    );
  }

  const { model, summary, weights, dailySeries, completionHistogram, interactionsBreakdown, embeddingBreakdown, reelsTable } = data;
  const trainingPct = Math.min(100, Math.round((summary.allTimeImpressions / Math.max(1, model.minSamplesForTraining)) * 100));

  return (
    <div className="space-y-6">
      {/* Header & controls */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-violet-300">
            <Brain className="h-3.5 w-3.5" /> Reels ML Observatory
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-white">
            Live Ranking, Embeddings & Watch Telemetry
          </h2>
          <p className="mt-1 text-xs text-zinc-400">
            Model <code className="text-violet-300">{model.version}</code> · Provider{' '}
            <code className="text-sky-300">{model.embeddingProvider}</code> ({model.embeddingModel})
            {model.accuracyPct !== null ? ` · Validation Acc ${model.accuracyPct}%` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
            {([7, 14, 30] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDays(d)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  days === d ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {d}d
              </button>
            ))}
          </div>

          <button
            onClick={handleBackfill}
            disabled={backfilling}
            className="inline-flex items-center gap-1.5 rounded-xl border border-violet-500/30 bg-violet-500/15 px-3.5 py-2 text-xs font-semibold text-violet-200 hover:bg-violet-500/25 disabled:opacity-50"
          >
            {backfilling ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            Re-run Embeddings
          </button>

          <button
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {/* Training readiness banner */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-zinc-200">
              {model.isLearned
                ? `Learned Ranker Active (${model.version} on ${model.trainedSamples ?? 0} samples)`
                : model.readyForTraining
                  ? `Ready to train learned ranker (${summary.allTimeImpressions} watch events collected)`
                  : `Collecting training data (${summary.allTimeImpressions} / ${model.minSamplesForTraining} watch events)`}
            </span>
            <span className="font-mono text-zinc-400">{trainingPct}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-800">
            <div
              className={`h-full rounded-full transition-all ${model.isLearned ? 'bg-emerald-500' : 'bg-violet-500'}`}
              style={{ width: `${trainingPct}%` }}
            />
          </div>
        </div>
        <div className="text-[11px] text-zinc-400 shrink-0">
          Users w/ affinity: <strong className="text-white">{summary.usersWithAffinity}</strong> · Similar pairs:{' '}
          <strong className="text-white">{summary.usersWithSimilarity}</strong>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <Kpi icon={Cpu} label="Embedding Coverage" value={`${summary.embeddingCoveragePct}%`} sub={`${summary.embeddedReels}/${summary.totalReels} reels (384d)`} color="text-violet-400" />
        <Kpi icon={Activity} label="Watch Events" value={String(summary.allTimeImpressions)} sub={`${summary.watchEventsInRange} in ${days}d`} color="text-sky-400" />
        <Kpi icon={CheckCircle2} label="Avg Completion" value={`${summary.avgCompletionPct}%`} sub={`${summary.completionRatePct}% finished ≥75%`} color="text-emerald-400" />
        <Kpi icon={Clock} label="Avg Watch Time" value={`${summary.avgWatchSec}s`} sub={`Last ${days} days`} color="text-amber-400" />
        <Kpi icon={Repeat} label="Rewatch Rate" value={`${summary.rewatchRatePct}%`} sub="Loops ≥ 1×" color="text-indigo-400" />
        <Kpi icon={FastForward} label="Fast Skip Rate" value={`${summary.fastSkipRatePct}%`} sub="Skipped < 2s" color="text-rose-400" />
      </div>

      {/* Row 1: Daily Watch Telemetry + Avg Completion / Watch Sec */}
      <div className="grid gap-5 xl:grid-cols-2">
        <ChartCard
          title="Daily Watch Telemetry"
          subtitle="Impressions, completions (≥75%), rewatches, and fast skips (<2s)"
        >
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={dailySeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="label" stroke="#71717a" fontSize={11} />
              <YAxis stroke="#71717a" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Area type="monotone" dataKey="impressions" name="Impressions" stroke="#38bdf8" fill="#38bdf8" fillOpacity={0.18} />
              <Area type="monotone" dataKey="completions" name="Completions" stroke="#10b981" fill="#10b981" fillOpacity={0.18} />
              <Area type="monotone" dataKey="rewatches" name="Rewatches" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.15} />
              <Area type="monotone" dataKey="fastSkips" name="Fast Skips" stroke="#f43f5e" fill="#f43f5e" fillOpacity={0.15} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Daily Avg Completion % & Watch Time"
          subtitle="Tracks retention quality over time"
        >
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={dailySeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="label" stroke="#71717a" fontSize={11} />
              <YAxis yAxisId="left" stroke="#10b981" fontSize={11} unit="%" />
              <YAxis yAxisId="right" orientation="right" stroke="#f59e0b" fontSize={11} unit="s" />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line yAxisId="left" type="monotone" dataKey="avgCompletionPct" name="Avg Completion %" stroke="#10b981" strokeWidth={2.2} dot={{ r: 3 }} />
              <Line yAxisId="right" type="monotone" dataKey="avgWatchSec" name="Avg Watch (s)" stroke="#f59e0b" strokeWidth={2.2} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Row 2: Completion Histogram + Signal Weights */}
      <div className="grid gap-5 xl:grid-cols-2">
        <ChartCard
          title="Completion Rate Distribution"
          subtitle="How deeply users watch Reels before scrolling away"
        >
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={completionHistogram}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="bucket" stroke="#71717a" fontSize={11} />
              <YAxis stroke="#71717a" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" name="Watch Events" radius={[6, 6, 0, 0]}>
                {completionHistogram.map((entry, idx) => (
                  <Cell key={entry.bucket} fill={idx === 0 ? '#f43f5e' : idx === 4 ? '#10b981' : '#8b5cf6'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Active Ranking Signal Weights"
          subtitle={`Loaded from ${model.isLearned ? 'Redis (learned model)' : 'Bayesian heuristic-v1 defaults'}`}
        >
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={weights} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis type="number" stroke="#71717a" fontSize={11} />
              <YAxis type="category" dataKey="signal" stroke="#a1a1aa" fontSize={11} width={90} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="weight" name="Weight" radius={[0, 6, 6, 0]}>
                {weights.map((entry) => (
                  <Cell key={entry.signal} fill={entry.isPenalty ? '#f43f5e' : '#38bdf8'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Row 3: Embedding Coverage Pie + Reel Interactions */}
      <div className="grid gap-5 xl:grid-cols-2">
        <ChartCard
          title="Reel Embedding Coverage"
          subtitle="384-dim Xenova vector coverage for semantic similarity"
        >
          <ResponsiveContainer width="100%" height={230}>
            <PieChart>
              <Pie
                data={embeddingBreakdown}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
              >
                {embeddingBreakdown.map((entry, idx) => (
                  <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          title="Reel Interaction Signals"
          subtitle={`Total platform interactions: ${summary.totalInteractions} · Not interested: ${summary.notInterestedCount}`}
        >
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={interactionsBreakdown}>
              <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
              <XAxis dataKey="type" stroke="#71717a" fontSize={11} />
              <YAxis stroke="#71717a" fontSize={11} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Bar dataKey="count" name="Events" radius={[6, 6, 0, 0]}>
                {interactionsBreakdown.map((entry, idx) => (
                  <Cell key={entry.type} fill={INTERACTION_COLORS[idx % INTERACTION_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Per-Reel ML Score Table */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-800 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-white">Per-Reel ML Scores & Telemetry</h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Smoothed completion, rewatch, fast-skip penalty, and vector embedding status per reel
            </p>
          </div>
          <span className="text-xs text-zinc-500">{reelsTable.length} reels</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-950/60 text-zinc-400 uppercase tracking-wider text-[10.5px]">
              <tr>
                <th className="px-4 py-3">Caption / ID</th>
                <th className="px-4 py-3">Embedding</th>
                <th className="px-4 py-3 text-right">Impr.</th>
                <th className="px-4 py-3 text-right">Avg Compl.</th>
                <th className="px-4 py-3 text-right">Rewatches</th>
                <th className="px-4 py-3 text-right">Fast Skips</th>
                <th className="px-4 py-3 text-right">ML Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {reelsTable.map((r) => (
                <tr key={r.reelId} className="hover:bg-zinc-800/40">
                  <td className="px-4 py-3 max-w-[260px]">
                    <div className="truncate font-medium text-zinc-100">{r.caption}</div>
                    <div className="truncate font-mono text-[10.5px] text-zinc-500">{r.reelId}</div>
                  </td>
                  <td className="px-4 py-3">
                    {r.embedded ? (
                      <span className="inline-flex items-center rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-300">
                        {r.embeddingProvider} {r.embeddingDim}d
                      </span>
                    ) : (
                      <span className="inline-flex items-center rounded-full bg-zinc-800 border border-zinc-700 px-2 py-0.5 text-[10.5px] font-semibold text-zinc-400">
                        none (0d)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-zinc-200">{r.impressions}</td>
                  <td className="px-4 py-3 text-right font-mono text-emerald-300">{r.avgCompletionPct}%</td>
                  <td className="px-4 py-3 text-right font-mono text-violet-300">{r.rewatches}</td>
                  <td className="px-4 py-3 text-right font-mono text-rose-300">{r.fastSkips}</td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-sky-300">{r.mlScore.toFixed(4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

const tooltipStyle = {
  backgroundColor: '#09090b',
  border: '1px solid #27272a',
  borderRadius: '10px',
  fontSize: '12px',
  color: '#f4f4f5',
};

function Kpi({
  icon: Icon,
  label,
  value,
  sub,
  color,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  sub: string;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="flex items-center justify-between text-[11px] text-zinc-400">
        <span>{label}</span>
        <Icon className={`h-4 w-4 ${color}`} />
      </div>
      <div className="mt-2 text-2xl font-bold text-white">{value}</div>
      <div className="mt-0.5 text-[11px] text-zinc-500 truncate">{sub}</div>
    </div>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-4">
        <h3 className="text-sm font-bold text-white">{title}</h3>
        <p className="text-xs text-zinc-400 mt-0.5">{subtitle}</p>
      </div>
      {children}
    </div>
  );
}
