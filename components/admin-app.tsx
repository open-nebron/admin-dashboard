'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Ban,
  BarChart3,
  Bot,
  Brain,
  CheckCircle2,
  Command,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Flag,
  Gem,
  Heart,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  MicOff,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Search,
  Server,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Target,
  Trash2,
  TrendingUp,
  UserX,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  adminApi,
  WEB_URL,
  type AdminRole,
  type AdminUser,
  type AnalyticsRange,
  type AnalyticsResponse,
  type AuditLogItem,
  type BotItem,
  type ContentItem,
  type LiveVoiceResponse,
  type ManagedSpace,
  type ManagedUser,
  type OverviewResponse,
  type SystemHealthResponse,
} from '@/lib/admin-api';
import { ConfigPanel } from '@/components/config-panel';
import { PlansPanel } from '@/components/plans-panel';
import { ReelsMlPanel } from '@/components/reels-ml-panel';
import { CommandPalette } from '@/components/command-palette';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { UserInspector } from '@/components/user-inspector';
import { SpaceInspector } from '@/components/space-inspector';
import { AcquisitionPanel } from '@/components/acquisition-panel';
import { ReportsPanel } from '@/components/reports-panel';
import { AnnouncementsPanel } from '@/components/announcements-panel';
import { OpsPanel } from '@/components/ops-panel';
import { InsightsPanel } from '@/components/insights-panel';

type TabId =
  | 'overview'
  | 'analytics'
  | 'acquisition'
  | 'insights'
  | 'reels_ml'
  | 'users'
  | 'spaces'
  | 'reports'
  | 'moderation'
  | 'announcements'
  | 'bots'
  | 'voice'
  | 'health'
  | 'ops'
  | 'plans'
  | 'config'
  | 'audit';

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'analytics', label: 'Analytics', icon: TrendingUp },
  { id: 'acquisition', label: 'Acquisition', icon: Target },
  { id: 'insights', label: 'Chat & Devices', icon: BarChart3 },
  { id: 'reels_ml', label: 'Reels ML', icon: Brain },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'spaces', label: 'Spaces', icon: Layers },
  { id: 'reports', label: 'Reports Queue', icon: Flag },
  { id: 'moderation', label: 'Moderation', icon: FileText },
  { id: 'announcements', label: 'Announcements', icon: Megaphone },
  { id: 'bots', label: 'Bots & Apps', icon: Bot },
  { id: 'voice', label: 'Live Voice', icon: Volume2 },
  { id: 'health', label: 'System Health', icon: Server },
  { id: 'ops', label: 'Ops & Security', icon: Wrench },
  { id: 'plans', label: 'Crystel Plans', icon: Gem },
  { id: 'config', label: 'Platform Config', icon: SlidersHorizontal },
  { id: 'audit', label: 'Audit Logs', icon: ScrollText },
];

function formatNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}

function generateRandom(length = 48): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  const arr = new Uint8Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (b) => chars[b % chars.length]).join('');
}

async function sha256Base64Url(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(buf))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function Avatar({ src, name, size = 'sm' }: { src?: string | null; name: string; size?: 'sm' | 'md' | 'lg' }) {
  const cls = size === 'lg' ? 'h-12 w-12 text-sm' : size === 'md' ? 'h-9 w-9 text-xs' : 'h-7 w-7 text-[10px]';
  if (src) {
    return <img src={src} alt={name} className={`${cls} rounded-full object-cover border border-zinc-800 shrink-0`} />;
  }
  return (
    <div className={`${cls} rounded-full bg-zinc-800 border border-zinc-700/70 flex items-center justify-center font-semibold text-zinc-300 shrink-0`}>
      {(name || '?').slice(0, 2).toUpperCase()}
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  accent = 'indigo',
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  accent?: 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';
}) {
  const accentMap = {
    indigo: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20',
    emerald: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    amber: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    rose: 'bg-rose-500/10 text-rose-400 border-rose-500/20',
    sky: 'bg-sky-500/10 text-sky-400 border-sky-500/20',
  };
  return (
    <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4 flex flex-col justify-between gap-3 hover:border-zinc-700 transition-colors">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-400">{label}</span>
        <div className={`h-8 w-8 rounded-xl border flex items-center justify-center ${accentMap[accent]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div>
        <div className="text-2xl font-bold tracking-tight text-white">{value}</div>
        {sub && <p className="text-[11px] text-zinc-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  );
}

export function AdminApp() {
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [tab, setTab] = useState<TabId>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  // Data states
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [analyticsRange, setAnalyticsRange] = useState<AnalyticsRange>('30d');
  const [usersData, setUsersData] = useState<{ users: ManagedUser[]; total: number }>({ users: [], total: 0 });
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('all');
  const [spacesData, setSpacesData] = useState<{ spaces: ManagedSpace[]; total: number }>({ spaces: [], total: 0 });
  const [spaceSearch, setSpaceSearch] = useState('');
  const [spaceVis, setSpaceVis] = useState('all');
  const [contentType, setContentType] = useState<'posts' | 'reels'>('posts');
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [contentSearch, setContentSearch] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);
  const [bots, setBots] = useState<BotItem[]>([]);
  const [liveVoice, setLiveVoice] = useState<LiveVoiceResponse | null>(null);
  const [health, setHealth] = useState<SystemHealthResponse | null>(null);
  const [latencyHistory, setLatencyHistory] = useState<
    Record<string, Array<{ ts: string; ms: number; status: 'healthy' | 'degraded' | 'down' }>>
  >({});
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [busy, setBusy] = useState(false);

  // Advanced console states
  const [adminRole, setAdminRole] = useState<AdminRole>('super_admin');
  const [cmdOpen, setCmdOpen] = useState(false);
  const [autoRefreshSec, setAutoRefreshSec] = useState<0 | 10 | 30 | 60>(0);
  const [inspectedUserId, setInspectedUserId] = useState<string | null>(null);
  const [inspectedSpaceId, setInspectedSpaceId] = useState<string | null>(null);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedSpaceIds, setSelectedSpaceIds] = useState<string[]>([]);
  const [selectedBotIds, setSelectedBotIds] = useState<string[]>([]);
  const [auditQuery, setAuditQuery] = useState('');
  const [auditTargetType, setAuditTargetType] = useState('all');
  const [auditActor, setAuditActor] = useState('');
  const [selectedAuditLog, setSelectedAuditLog] = useState<AuditLogItem | null>(null);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    confirmWord?: string;
    confirmLabel?: string;
    run: () => Promise<void>;
  } | null>(null);

  const notify = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ text, tone });
    setTimeout(() => setToast(null), 3200);
  }, []);

  useEffect(() => {
    adminApi
      .getMe()
      .then((res) => {
        setAdmin(res.admin);
        adminApi.getMyRole().then((r) => setAdminRole(r.role)).catch(() => undefined);
      })
      .catch(() => setAdmin(null))
      .finally(() => setAuthLoading(false));
  }, []);

  // Global ⌘K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    if (!admin) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [admin]);

  const loadTab = useCallback(async () => {
    if (!admin) return;
    setBusy(true);
    try {
      if (tab === 'overview') {
        setOverview(await adminApi.getOverview());
      } else if (tab === 'analytics') {
        setAnalytics(await adminApi.getAnalytics(analyticsRange));
      } else if (tab === 'users') {
        const res = await adminApi.getUsers({ q: userSearch, filter: userFilter });
        setUsersData({ users: res.users, total: res.total });
      } else if (tab === 'spaces') {
        const res = await adminApi.getSpaces({ q: spaceSearch, visibility: spaceVis });
        setSpacesData({ spaces: res.spaces, total: res.total });
      } else if (tab === 'moderation') {
        const res = await adminApi.getContent({ type: contentType, q: contentSearch, showDeleted });
        setContentItems(res.items);
      } else if (tab === 'bots') {
        setBots((await adminApi.getBots()).bots);
      } else if (tab === 'voice') {
        setLiveVoice(await adminApi.getLiveVoice());
      } else if (tab === 'health') {
        const res = await adminApi.getSystemHealth();
        setHealth(res);
        const ts = new Date().toLocaleTimeString(undefined, { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
        setLatencyHistory((prev) => {
          const next = { ...prev };
          for (const svc of res.services) {
            const list = next[svc.name] ? [...next[svc.name]] : [];
            list.push({ ts, ms: svc.latencyMs, status: svc.status });
            next[svc.name] = list.slice(-30);
          }
          return next;
        });
      } else if (tab === 'audit') {
        setAuditLogs(
          (
            await adminApi.searchAuditLogs({
              q: auditQuery || undefined,
              actor: auditActor || undefined,
              targetType: auditTargetType,
            })
          ).logs
        );
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load data', 'err');
    } finally {
      setBusy(false);
    }
  }, [admin, tab, analyticsRange, userSearch, userFilter, spaceSearch, spaceVis, contentType, contentSearch, showDeleted, auditQuery, auditActor, auditTargetType, notify]);

  useEffect(() => {
    void loadTab();
  }, [loadTab]);

  // Global user-configurable live auto-refresh timer
  useEffect(() => {
    if (!admin || autoRefreshSec === 0) return;
    const t = setInterval(() => {
      void loadTab();
    }, autoRefreshSec * 1000);
    return () => clearInterval(t);
  }, [admin, autoRefreshSec, loadTab]);

  // Auto-refresh live voice every 10s when viewing voice tab
  useEffect(() => {
    if (!admin || tab !== 'voice') return;
    const t = setInterval(() => {
      adminApi.getLiveVoice().then(setLiveVoice).catch(() => undefined);
    }, 10000);
    return () => clearInterval(t);
  }, [admin, tab]);

  // Auto-poll system health every 5s to animate per-service latency bars
  useEffect(() => {
    if (!admin || tab !== 'health') return;
    const t = setInterval(() => {
      adminApi
        .getSystemHealth()
        .then((res) => {
          setHealth(res);
          const ts = new Date().toLocaleTimeString(undefined, {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });
          setLatencyHistory((prev) => {
            const next = { ...prev };
            for (const svc of res.services) {
              const list = next[svc.name] ? [...next[svc.name]] : [];
              list.push({ ts, ms: svc.latencyMs, status: svc.status });
              next[svc.name] = list.slice(-30);
            }
            return next;
          });
        })
        .catch(() => undefined);
    }, 5000);
    return () => clearInterval(t);
  }, [admin, tab]);

  const handleZenuxsLogin = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      const cfg = await adminApi.getZenuxsConfig();
      const state = generateRandom(32);
      const codeVerifier = generateRandom(64);
      const codeChallenge = await sha256Base64Url(codeVerifier);
      const redirectUri = `${window.location.origin}/oauth/callback`;

      sessionStorage.setItem('nebron_admin_oauth_state', state);
      sessionStorage.setItem('nebron_admin_oauth_verifier', codeVerifier);
      sessionStorage.setItem('nebron_admin_oauth_redirect', redirectUri);

      const qs = new URLSearchParams({
        response_type: 'code',
        client_id: cfg.clientId,
        redirect_uri: redirectUri,
        scope: cfg.scope || 'openid profile email',
        state,
        code_challenge: codeChallenge,
        code_challenge_method: 'S256',
      });
      window.location.href = `${cfg.authServer.replace(/\/+$/, '')}/oauth/authorize?${qs.toString()}`;
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Could not initiate Zenuxs OAuth');
      setSigningIn(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#060608] flex items-center justify-center text-zinc-400 gap-2 text-sm">
        <Loader2 className="h-4 w-4 animate-spin" /> Initializing Nebron Admin…
      </div>
    );
  }

  if (!admin) {
    return (
      <div className="min-h-screen bg-[#060608] flex items-center justify-center p-6 relative overflow-hidden">
        <div className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-indigo-600/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-emerald-600/10 blur-3xl" />
        <div className="relative w-full max-w-md rounded-2xl border border-zinc-800/80 bg-[#0c0c10]/95 backdrop-blur p-8 space-y-6 shadow-2xl">
          <div className="text-center space-y-3">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-500/15 border border-indigo-500/30">
              <ShieldCheck className="h-7 w-7 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">Nebron Admin Console</h1>
              <p className="text-xs text-zinc-400 mt-1">
                Open-source platform control, moderation & real-time analytics
              </p>
            </div>
          </div>

          {authError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleZenuxsLogin}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 px-4 py-3 text-sm font-semibold text-white transition-colors shadow-lg shadow-indigo-500/20"
          >
            {signingIn ? <Loader2 className="h-4 w-4 animate-spin" /> : <Shield className="h-4 w-4" />}
            Continue with Zenuxs Account
          </button>

          <p className="text-center text-[11px] text-zinc-500">
            Restricted to authorized Nebron administrators · MIT Open Source
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#060608] text-zinc-100">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-2.5 text-xs font-medium shadow-2xl ${
            toast.tone === 'ok'
              ? 'border-emerald-500/30 bg-emerald-950/90 text-emerald-200'
              : 'border-rose-500/30 bg-rose-950/90 text-rose-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/60 md:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-zinc-800/80 bg-[#09090d] flex flex-col transition-transform md:static md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-4 border-b border-zinc-800/80">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-emerald-500 flex items-center justify-center font-black text-white text-sm shadow-lg">
              N
            </div>
            <div>
              <p className="text-sm font-bold text-white leading-none">Nebron Admin</p>
              <p className="text-[10px] text-emerald-400 mt-1 flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live Console
              </p>
            </div>
          </div>
          <button
            type="button"
            className="md:hidden p-1 text-zinc-400 hover:text-white"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium transition-colors ${
                  active
                    ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-500/25'
                    : 'text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100 border border-transparent'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-zinc-800/80 p-3 space-y-2">
          <div className="flex items-center gap-2.5 px-1">
            <Avatar src={admin.avatarUrl} name={admin.name || admin.username} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{admin.name || admin.username}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <p className="truncate text-[10px] text-zinc-500">@{admin.username}</p>
                <span className="shrink-0 rounded bg-indigo-500/15 border border-indigo-500/25 px-1.5 py-0.2 text-[9px] font-mono uppercase text-indigo-300">
                  {adminRole.replace('_', ' ')}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              await adminApi.logout();
              setAdmin(null);
            }}
            className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 hover:bg-zinc-800 px-3 py-1.5 text-[11px] font-medium text-zinc-300 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
        <header className="h-14 shrink-0 border-b border-zinc-800/80 bg-[#09090d]/80 backdrop-blur flex items-center justify-between px-4 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h2 className="text-sm font-semibold text-white capitalize truncate">
              {NAV_ITEMS.find((n) => n.id === tab)?.label}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800"
              title="Command Palette (⌘K / Ctrl+K)"
            >
              <Command className="h-3 w-3 text-zinc-400" />
              <span>Search…</span>
              <kbd className="rounded bg-zinc-800 px-1 text-[9px] font-mono text-zinc-400">⌘K</kbd>
            </button>
            <select
              value={autoRefreshSec}
              onChange={(e) => setAutoRefreshSec(Number(e.target.value) as 0 | 10 | 30 | 60)}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-[11px] text-zinc-300 outline-none"
              title="Live Auto-Refresh"
            >
              <option value={0}>Auto: Off</option>
              <option value={10}>Auto: 10s</option>
              <option value={30}>Auto: 30s</option>
              <option value={60}>Auto: 60s</option>
            </select>
            <a
              href={WEB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden lg:inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-300 hover:bg-zinc-800"
            >
              Open Nebron <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={() => void loadTab()}
              disabled={busy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} /> Refresh
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* OVERVIEW */}
          {tab === 'overview' && overview && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <KpiCard label="Total Users" value={formatNum(overview.kpis.totalUsers)} sub={`${overview.kpis.verifiedUsers} verified · ${overview.kpis.bannedUsers} banned`} icon={Users} accent="indigo" />
                <KpiCard label="Total Spaces" value={formatNum(overview.kpis.totalSpaces)} sub={`${overview.kpis.openSpaces} open · ${overview.kpis.totalChannels} channels`} icon={Layers} accent="emerald" />
                <KpiCard label="Posts & Reels" value={formatNum(overview.kpis.totalPosts + overview.kpis.totalReels)} sub={`${overview.kpis.totalPosts} posts · ${overview.kpis.totalReels} reels`} icon={Film} accent="sky" />
                <KpiCard label="Live in Voice" value={overview.kpis.activeVoiceUsers} sub={`${overview.kpis.activeVoiceRooms} active rooms`} icon={Volume2} accent="emerald" />
                <KpiCard label="Messages Today" value={formatNum(overview.kpis.messagesToday)} sub="Across DMs & Spaces" icon={MessageSquare} accent="indigo" />
                <KpiCard label="Active Stories" value={formatNum(overview.kpis.totalStories)} icon={Activity} accent="amber" />
                <KpiCard label="Registered Bots" value={formatNum(overview.kpis.totalBots)} icon={Bot} accent="sky" />
                <KpiCard label="Admins & Mods" value={overview.kpis.adminUsers} sub={`${overview.kpis.privateUsers} private profiles`} icon={ShieldCheck} accent="rose" />
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <div className="xl:col-span-2 rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h3 className="text-sm font-semibold text-white">30-Day Platform Growth</h3>
                      <p className="text-xs text-zinc-500">New signups, spaces, posts & reels</p>
                    </div>
                  </div>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={overview.growthSeries}>
                        <defs>
                          <linearGradient id="gUsers" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                            <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="gReels" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f1f26" />
                        <XAxis dataKey="label" stroke="#71717a" fontSize={11} />
                        <YAxis stroke="#71717a" fontSize={11} allowDecimals={false} />
                        <Tooltip contentStyle={{ background: '#111116', border: '1px solid #27272a', borderRadius: 12, fontSize: 12 }} />
                        <Area type="monotone" dataKey="users" name="Users" stroke="#6366f1" fill="url(#gUsers)" strokeWidth={2} />
                        <Area type="monotone" dataKey="reels" name="Reels" stroke="#10b981" fill="url(#gReels)" strokeWidth={2} />
                        <Area type="monotone" dataKey="posts" name="Posts" stroke="#f59e0b" fill="transparent" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 flex flex-col">
                  <h3 className="text-sm font-semibold text-white">Space Visibility Split</h3>
                  <p className="text-xs text-zinc-500 mb-2">Open vs Public vs Unlisted vs Private</p>
                  <div className="h-52 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={overview.visibilityDistribution} dataKey="value" nameKey="name" innerRadius={50} outerRadius={78} paddingAngle={3}>
                          {overview.visibilityDistribution.map((entry) => (
                            <Cell key={entry.name} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ background: '#111116', border: '1px solid #27272a', borderRadius: 10, fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {overview.visibilityDistribution.map((v) => (
                      <div key={v.name} className="flex items-center justify-between rounded-lg bg-zinc-900/70 px-2.5 py-1.5 text-xs">
                        <span className="flex items-center gap-1.5 text-zinc-300">
                          <span className="h-2 w-2 rounded-full" style={{ background: v.color }} />
                          {v.name}
                        </span>
                        <span className="font-semibold text-white">{v.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5">
                <h3 className="text-sm font-semibold text-white mb-3">Top Spaces</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {overview.topSpaces.map((s) => (
                    <div key={s.id} className="flex items-center gap-3 rounded-xl border border-zinc-800/70 bg-zinc-900/40 p-3">
                      <Avatar src={s.iconUrl} name={s.name} size="md" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <p className="truncate text-xs font-semibold text-white">{s.name}</p>
                          {s.verified && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-400 shrink-0" />}
                        </div>
                        <p className="text-[11px] text-zinc-400 capitalize">
                          {s.memberCount} members · {s.visibility}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* ANALYTICS */}
          {tab === 'analytics' && analytics && (
            <>
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="inline-flex flex-wrap rounded-xl border border-zinc-800 bg-[#0c0c10] p-1 gap-1">
                  {([
                    { id: '1h', label: '1H' },
                    { id: '6h', label: '6H' },
                    { id: '24h', label: '24H' },
                    { id: '7d', label: '7D' },
                    { id: '30d', label: '30D' },
                    { id: '90d', label: '90D' },
                    { id: '365d', label: '365D' },
                    { id: 'all', label: 'All Time' },
                  ] as Array<{ id: AnalyticsRange; label: string }>).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => setAnalyticsRange(r.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                        analyticsRange === r.id ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => adminApi.downloadCsv('users').catch(() => notify('Export failed', 'err'))}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800"
                  >
                    <Download className="h-3.5 w-3.5" /> Users CSV
                  </button>
                  <button
                    type="button"
                    onClick={() => adminApi.downloadCsv('spaces').catch(() => notify('Export failed', 'err'))}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-800"
                  >
                    <Download className="h-3.5 w-3.5" /> Spaces CSV
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                <KpiCard label="Reel Views" value={formatNum(analytics.engagement.reelViews)} icon={Eye} accent="sky" />
                <KpiCard label="Total Likes" value={formatNum(analytics.engagement.totalLikes)} icon={Heart} accent="rose" />
                <KpiCard label="Comments" value={formatNum(analytics.engagement.totalComments)} icon={MessageSquare} accent="indigo" />
                <KpiCard label="Verified Rate" value={`${analytics.funnel.verifiedRate}%`} icon={CheckCircle2} accent="emerald" />
                <KpiCard label="Open Space %" value={`${analytics.funnel.openSpaceRate}%`} icon={Layers} accent="amber" />
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
                <div className="xl:col-span-2 rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5">
                  <h3 className="text-sm font-semibold text-white mb-4">
                    {analytics.granularity === 'monthly'
                      ? 'Monthly Activity'
                      : analytics.granularity === 'hourly'
                      ? 'Hourly Activity'
                      : analytics.granularity === 'sub-hourly'
                      ? 'Live Activity'
                      : 'Daily Activity'}{' '}
                    ({analytics.range === 'all' ? 'All Time' : analytics.range.toUpperCase()})
                  </h3>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.series}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#1f1f26" />
                        <XAxis dataKey="label" stroke="#71717a" fontSize={11} />
                        <YAxis stroke="#71717a" fontSize={11} allowDecimals={false} />
                        <Tooltip contentStyle={{ background: '#111116', border: '1px solid #27272a', borderRadius: 10, fontSize: 12 }} />
                        <Bar dataKey="users" name="Signups" fill="#6366f1" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="posts" name="Posts" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="reels" name="Reels" fill="#10b981" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
                  <h3 className="text-sm font-semibold text-white">Channel Types</h3>
                  <div className="space-y-2">
                    {analytics.channelTypes.map((c) => {
                      const max = analytics.channelTypes[0]?.count || 1;
                      const pct = Math.max(4, Math.round((c.count / max) * 100));
                      return (
                        <div key={c.kind} className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className="capitalize text-zinc-300">{c.kind}</span>
                            <span className="font-semibold text-white">{c.count}</span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-zinc-900 overflow-hidden">
                            <div className="h-full rounded-full bg-indigo-500" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5">
                <h3 className="text-sm font-semibold text-white mb-3">Top Creators Leaderboard</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="text-left text-zinc-500 border-b border-zinc-800">
                        <th className="py-2 pr-4">#</th>
                        <th className="py-2 pr-4">Creator</th>
                        <th className="py-2 pr-4">Followers</th>
                        <th className="py-2 pr-4">Following</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/60">
                      {analytics.topCreators.map((u, idx) => (
                        <tr key={u.userId} className="hover:bg-zinc-900/40">
                          <td className="py-2.5 pr-4 text-zinc-500 font-mono">{idx + 1}</td>
                          <td className="py-2.5 pr-4">
                            <div className="flex items-center gap-2.5">
                              <Avatar src={u.avatarUrl} name={u.name || u.username} />
                              <div>
                                <p className="font-medium text-white flex items-center gap-1">
                                  {u.name || u.username}
                                  {u.verified && <CheckCircle2 className="h-3 w-3 text-indigo-400" />}
                                </p>
                                <p className="text-[11px] text-zinc-500">@{u.username}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-2.5 pr-4 font-semibold text-white">{u.followerCount}</td>
                          <td className="py-2.5 pr-4 text-zinc-400">{u.followingCount}</td>
                          <td className="py-2.5">
                            {u.verified ? (
                              <span className="rounded-full bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 text-[10px] text-indigo-300">Verified</span>
                            ) : (
                              <span className="text-zinc-500">Standard</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}

          {/* USERS */}
          {tab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                  <input
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name, username, or user ID…"
                    className="w-full rounded-xl border border-zinc-800 bg-[#0c0c10] pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <select
                  value={userFilter}
                  onChange={(e) => setUserFilter(e.target.value)}
                  className="rounded-xl border border-zinc-800 bg-[#0c0c10] px-3 py-2 text-xs text-zinc-200 outline-none"
                >
                  <option value="all">All Users</option>
                  <option value="verified">Verified</option>
                  <option value="banned">Banned</option>
                  <option value="private">Private</option>
                  <option value="admin">Admins</option>
                </select>
                <button
                  type="button"
                  onClick={() => adminApi.downloadCsv('users').catch(() => notify('Export failed', 'err'))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-[#0c0c10] px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-900"
                >
                  <Download className="h-3.5 w-3.5" /> CSV ({usersData.total})
                </button>
              </div>

              {((usersData as any).acquisitionSummary?.byPlatform?.length > 0 ||
                (usersData as any).acquisitionSummary?.bySpace?.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                      Signups by Platform
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {((usersData as any).acquisitionSummary?.byPlatform || []).map((item: { platform: string; count: number }) => (
                        <span
                          key={item.platform}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 px-2.5 py-1 text-[11px] text-zinc-200"
                        >
                          <span className="capitalize">{item.platform.replace(/_/g, ' ')}</span>
                          <span className="font-mono text-indigo-400">{item.count}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-3.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 mb-2">
                      Signups by Space Invite
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {((usersData as any).acquisitionSummary?.bySpace || []).length > 0 ? (
                        ((usersData as any).acquisitionSummary?.bySpace || []).map((item: { spaceId: string; spaceName: string; count: number }) => (
                          <span
                            key={item.spaceId}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-200"
                          >
                            <span className="truncate max-w-[160px]">{item.spaceName}</span>
                            <span className="font-mono text-emerald-400">{item.count}</span>
                          </span>
                        ))
                      ) : (
                        <span className="text-[11px] text-zinc-500">No space-invite signups recorded yet</span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {selectedUserIds.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-500/30 bg-indigo-950/30 px-4 py-2.5 text-xs">
                  <span className="font-semibold text-indigo-200">
                    {selectedUserIds.length} user{selectedUserIds.length === 1 ? '' : 's'} selected
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['verify', 'unverify', 'ban', 'unban'] as const).map((act) => (
                      <button
                        key={act}
                        type="button"
                        onClick={async () => {
                          const run = async () => {
                            const r = await adminApi.bulkAction({ resource: 'users', action: act, ids: selectedUserIds });
                            notify(`Bulk ${act}: updated ${r.affected} users`);
                            setSelectedUserIds([]);
                            setConfirmState(null);
                            void loadTab();
                          };
                          if (act === 'ban') {
                            setConfirmState({
                              title: `Ban ${selectedUserIds.length} selected users?`,
                              description: 'They will immediately lose access to Nebron.',
                              confirmWord: 'BAN',
                              confirmLabel: 'Ban Selected',
                              run,
                            });
                          } else {
                            await run();
                          }
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] capitalize ${
                          act === 'ban'
                            ? 'border-rose-500/30 bg-rose-500/15 text-rose-200'
                            : 'border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-zinc-200'
                        }`}
                      >
                        {act}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setSelectedUserIds([])}
                      className="rounded-lg px-2 py-1 text-[11px] text-zinc-400 hover:text-white"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-zinc-500 border-b border-zinc-800">
                      <th className="p-3 w-8">
                        <input
                          type="checkbox"
                          checked={usersData.users.length > 0 && selectedUserIds.length === usersData.users.length}
                          onChange={(e) =>
                            setSelectedUserIds(e.target.checked ? usersData.users.map((u) => u.userId) : [])
                          }
                        />
                      </th>
                      <th className="p-3">User</th>
                      <th className="p-3">Source / Space</th>
                      <th className="p-3">Followers</th>
                      <th className="p-3">Flags</th>
                      <th className="p-3">Joined</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {usersData.users.map((u) => (
                      <tr key={u.userId} className="hover:bg-zinc-900/40">
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={selectedUserIds.includes(u.userId)}
                            onChange={(e) =>
                              setSelectedUserIds((prev) =>
                                e.target.checked ? [...prev, u.userId] : prev.filter((id) => id !== u.userId)
                              )
                            }
                          />
                        </td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={() => setInspectedUserId(u.userId)}
                            className="flex items-center gap-2.5 text-left group"
                          >
                            <Avatar src={u.avatarUrl} name={u.name || u.username} size="md" />
                            <div>
                              <p className="font-semibold text-white group-hover:text-indigo-300 flex items-center gap-1">
                                {u.name || u.username}
                                {u.verified && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-400" />}
                              </p>
                              <p className="text-[11px] text-zinc-500">@{u.username}</p>
                            </div>
                          </button>
                        </td>
                        <td className="p-3">
                          <div className="flex flex-col gap-0.5">
                            <span className="text-[11px] text-zinc-200 capitalize">
                              {((u as any).signupPlatform || 'unknown').replace(/_/g, ' ')}
                            </span>
                            {(u as any).signupSpaceName || (u as any).signupSpaceId ? (
                              <span className="text-[10px] text-emerald-400 truncate max-w-[160px]">
                                Space: {(u as any).signupSpaceName || (u as any).signupSpaceId}
                              </span>
                            ) : (u as any).signupInviteCode ? (
                              <span className="text-[10px] text-indigo-300 font-mono">
                                Invite: {(u as any).signupInviteCode}
                              </span>
                            ) : (u as any).signupReferrer ? (
                              <span className="text-[10px] text-zinc-500 truncate max-w-[160px]">
                                {(u as any).signupReferrer}
                              </span>
                            ) : null}
                          </div>
                        </td>
                        <td className="p-3 text-zinc-300">{u.followerCount}</td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1">
                            {u.isAdmin && <span className="rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[10px] text-amber-300">Admin</span>}
                            {u.isBanned && <span className="rounded bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 text-[10px] text-rose-300">Banned</span>}
                            {u.isPrivate && <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">Private</span>}
                          </div>
                        </td>
                        <td className="p-3 text-zinc-500">{formatDate(u.createdAt)}</td>
                        <td className="p-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await adminApi.toggleUserVerify(u.userId, !u.verified);
                                notify(u.verified ? 'Removed verification' : 'User verified');
                                void loadTab();
                              }}
                              className="rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2 py-1 text-[11px] text-indigo-300"
                            >
                              {u.verified ? 'Unverify' : 'Verify'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await adminApi.toggleUserAdmin(u.userId, !u.isAdmin);
                                notify(u.isAdmin ? 'Admin revoked' : 'Admin granted');
                                void loadTab();
                              }}
                              className="rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2 py-1 text-[11px] text-amber-300"
                            >
                              {u.isAdmin ? 'Demote' : 'Admin'}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const reason = !u.isBanned ? window.prompt('Ban reason (optional):') || 'Policy violation' : undefined;
                                await adminApi.toggleUserBan(u.userId, !u.isBanned, reason);
                                notify(u.isBanned ? 'User unbanned' : 'User banned');
                                void loadTab();
                              }}
                              className="rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-2 py-1 text-[11px] text-rose-300 inline-flex items-center gap-1"
                            >
                              <Ban className="h-3 w-3" /> {u.isBanned ? 'Unban' : 'Ban'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SPACES */}
          {tab === 'spaces' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                  <input
                    value={spaceSearch}
                    onChange={(e) => setSpaceSearch(e.target.value)}
                    placeholder="Search spaces…"
                    className="w-full rounded-xl border border-zinc-800 bg-[#0c0c10] pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <select
                  value={spaceVis}
                  onChange={(e) => setSpaceVis(e.target.value)}
                  className="rounded-xl border border-zinc-800 bg-[#0c0c10] px-3 py-2 text-xs text-zinc-200 outline-none"
                >
                  <option value="all">All Visibility</option>
                  <option value="open">Open Community</option>
                  <option value="public">Public</option>
                  <option value="unlisted">Unlisted</option>
                  <option value="private">Private</option>
                </select>
                <button
                  type="button"
                  onClick={() => adminApi.downloadCsv('spaces').catch(() => notify('Export failed', 'err'))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-[#0c0c10] px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-900"
                >
                  <Download className="h-3.5 w-3.5" /> CSV ({spacesData.total})
                </button>
              </div>

              {selectedSpaceIds.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-500/30 bg-indigo-950/30 px-4 py-2.5 text-xs">
                  <span className="font-semibold text-indigo-200">{selectedSpaceIds.length} spaces selected</span>
                  <div className="flex items-center gap-1.5">
                    {(['verify', 'unverify', 'delete'] as const).map((act) => (
                      <button
                        key={act}
                        type="button"
                        onClick={() => {
                          const run = async () => {
                            const r = await adminApi.bulkAction({ resource: 'spaces', action: act, ids: selectedSpaceIds });
                            notify(`Bulk ${act}: ${r.affected} spaces affected`);
                            setSelectedSpaceIds([]);
                            setConfirmState(null);
                            void loadTab();
                          };
                          if (act === 'delete') {
                            setConfirmState({
                              title: `Delete ${selectedSpaceIds.length} spaces?`,
                              description: 'This permanently deletes all selected spaces.',
                              confirmWord: 'DELETE',
                              confirmLabel: 'Delete Spaces',
                              run,
                            });
                          } else {
                            void run();
                          }
                        }}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] capitalize ${
                          act === 'delete'
                            ? 'border-rose-500/30 bg-rose-500/15 text-rose-200'
                            : 'border-zinc-700 bg-zinc-900 text-zinc-200'
                        }`}
                      >
                        {act}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setSelectedSpaceIds([])}
                      className="rounded-lg px-2 py-1 text-[11px] text-zinc-400 hover:text-white"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {spacesData.spaces.map((s) => (
                  <div key={s.id} className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4 flex flex-col gap-3">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={selectedSpaceIds.includes(s.id)}
                        onChange={(e) =>
                          setSelectedSpaceIds((prev) =>
                            e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id)
                          )
                        }
                      />
                      <button
                        type="button"
                        onClick={() => setInspectedSpaceId(s.id)}
                        className="flex items-start gap-3 min-w-0 flex-1 text-left group"
                      >
                        <Avatar src={s.iconUrl} name={s.name} size="lg" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <h4 className="truncate text-sm font-semibold text-white group-hover:text-indigo-300">{s.name}</h4>
                            {s.verified && <CheckCircle2 className="h-4 w-4 text-indigo-400 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-0.5">
                            {s.memberCount} members {s.category ? `· ${s.category}` : ''}
                          </p>
                        </div>
                      </button>
                    </div>
                    {s.description && <p className="text-xs text-zinc-400 line-clamp-2">{s.description}</p>}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/70">
                      <select
                        value={s.visibility}
                        onChange={async (e) => {
                          const v = e.target.value as ManagedSpace['visibility'];
                          await adminApi.updateSpaceVisibility(s.id, v);
                          notify(`Updated visibility to ${v}`);
                          void loadTab();
                        }}
                        className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1 text-[11px] text-zinc-200 outline-none"
                      >
                        <option value="open">Open</option>
                        <option value="public">Public</option>
                        <option value="unlisted">Unlisted</option>
                        <option value="private">Private</option>
                      </select>
                      <div className="flex items-center gap-1.5">
                        {s.visibility === 'open' && (
                          <a
                            href={`${WEB_URL}/community/${s.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2 py-1 text-[11px] text-emerald-300"
                          >
                            View
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await adminApi.toggleSpaceVerify(s.id, !s.verified);
                            notify(s.verified ? 'Unverified space' : 'Space verified');
                            void loadTab();
                          }}
                          className="rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2 py-1 text-[11px] text-indigo-300"
                        >
                          {s.verified ? 'Unverify' : 'Verify'}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              title: `Delete space "${s.name}"?`,
                              description: 'This permanently removes the space. Type its exact name to confirm.',
                              confirmWord: s.name,
                              confirmLabel: 'Delete Space',
                              run: async () => {
                                await adminApi.deleteSpace(s.id);
                                notify('Space deleted');
                                setConfirmState(null);
                                void loadTab();
                              },
                            })
                          }
                          className="rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 p-1.5 text-rose-300"
                          title="Delete space"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MODERATION */}
          {tab === 'moderation' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex rounded-xl border border-zinc-800 bg-[#0c0c10] p-1 gap-1">
                  {(['posts', 'reels'] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setContentType(t)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize ${
                        contentType === t ? 'bg-indigo-600 text-white' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                  <input
                    value={contentSearch}
                    onChange={(e) => setContentSearch(e.target.value)}
                    placeholder={`Search ${contentType}…`}
                    className="w-full rounded-xl border border-zinc-800 bg-[#0c0c10] pl-9 pr-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <label className="inline-flex items-center gap-1.5 text-xs text-zinc-400 px-2">
                  <input type="checkbox" checked={showDeleted} onChange={(e) => setShowDeleted(e.target.checked)} />
                  Include deleted
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {contentItems.map((item) => (
                  <div
                    key={item.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                      item.deleted ? 'border-rose-500/30 bg-rose-950/10' : 'border-zinc-800/80 bg-[#0c0c10]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2">
                        <Avatar src={item.author.avatarUrl} name={item.author.name || item.author.username} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold text-white">{item.author.name || item.author.username}</p>
                          <p className="text-[10px] text-zinc-500">{formatDate(item.createdAt)}</p>
                        </div>
                        {item.deleted && (
                          <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] text-rose-300">Deleted</span>
                        )}
                      </div>
                      {item.mediaUrl && (
                        <img src={item.mediaUrl} alt="" className="h-44 w-full rounded-xl object-cover bg-black border border-zinc-800" />
                      )}
                      {item.text && <p className="text-xs text-zinc-300 line-clamp-3">{item.text}</p>}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-zinc-800/70">
                      <div className="flex items-center gap-3 text-[11px] text-zinc-500">
                        <span className="inline-flex items-center gap-1"><Heart className="h-3 w-3" /> {item.likeCount}</span>
                        <span className="inline-flex items-center gap-1"><MessageSquare className="h-3 w-3" /> {item.commentCount}</span>
                        {item.type === 'reels' && (
                          <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" /> {item.viewCount}</span>
                        )}
                      </div>
                      {item.deleted ? (
                        <button
                          type="button"
                          onClick={async () => {
                            await adminApi.restoreContent(item.type, item.id);
                            notify('Content restored');
                            void loadTab();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-300"
                        >
                          <RotateCcw className="h-3 w-3" /> Restore
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            await adminApi.deleteContent(item.type, item.id);
                            notify('Content removed');
                            void loadTab();
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-300"
                        >
                          <Trash2 className="h-3 w-3" /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* BOTS */}
          {tab === 'bots' && (
            <div className="space-y-4">
              {selectedBotIds.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-500/30 bg-indigo-950/30 px-4 py-2.5 text-xs">
                  <span className="font-semibold text-indigo-200">{selectedBotIds.length} bots selected</span>
                  <div className="flex items-center gap-1.5">
                    {(['verify', 'unverify', 'disable', 'enable'] as const).map((act) => (
                      <button
                        key={act}
                        type="button"
                        onClick={async () => {
                          const r = await adminApi.bulkAction({ resource: 'bots', action: act, ids: selectedBotIds });
                          notify(`Bulk ${act}: ${r.affected} bots updated`);
                          setSelectedBotIds([]);
                          void loadTab();
                        }}
                        className="rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1 text-[11px] capitalize text-zinc-200"
                      >
                        {act}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setSelectedBotIds([])}
                      className="rounded-lg px-2 py-1 text-[11px] text-zinc-400 hover:text-white"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {bots.length === 0 ? (
                  <p className="text-sm text-zinc-500">No bots found.</p>
                ) : (
                  bots.map((b) => (
                    <div key={b.id} className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={selectedBotIds.includes(b.id)}
                          onChange={(e) =>
                            setSelectedBotIds((prev) =>
                              e.target.checked ? [...prev, b.id] : prev.filter((id) => id !== b.id)
                            )
                          }
                        />
                        <Avatar src={b.avatarUrl} name={b.name} size="lg" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <h4 className="truncate text-sm font-semibold text-white">{b.name}</h4>
                            {b.verified && <CheckCircle2 className="h-4 w-4 text-indigo-400 shrink-0" />}
                          </div>
                          <p className="text-[11px] text-zinc-500">Owner: @{b.ownerUsername || 'unknown'}</p>
                        </div>
                      </div>
                      {b.description && <p className="text-xs text-zinc-400 line-clamp-2">{b.description}</p>}
                      <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-800/70">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminApi.toggleBotVerify(b.id, !b.verified);
                            notify(b.verified ? 'Bot unverified' : 'Bot verified');
                            void loadTab();
                          }}
                          className="rounded-lg border border-zinc-800 bg-zinc-900 hover:bg-zinc-800 px-2.5 py-1 text-[11px] text-indigo-300"
                        >
                          {b.verified ? 'Unverify' : 'Verify'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminApi.toggleBotDisable(b.id, !b.disabled);
                            notify(b.disabled ? 'Bot enabled' : 'Bot disabled');
                            void loadTab();
                          }}
                          className={`rounded-lg border px-2.5 py-1 text-[11px] ${
                            b.disabled
                              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                              : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                          }`}
                        >
                          {b.disabled ? 'Enable' : 'Disable'}
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* LIVE VOICE */}
          {tab === 'voice' && liveVoice && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/5 p-4 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="h-3 w-3 rounded-full bg-emerald-400 animate-pulse" />
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {liveVoice.totalParticipants} {liveVoice.totalParticipants === 1 ? 'person' : 'people'} in voice across {liveVoice.rooms.length} {liveVoice.rooms.length === 1 ? 'room' : 'rooms'}
                    </p>
                    <p className="text-[11px] text-zinc-400">Auto-refreshes every 10 seconds</p>
                  </div>
                </div>
              </div>

              {liveVoice.rooms.length === 0 ? (
                <div className="rounded-2xl border border-zinc-800 bg-[#0c0c10] p-10 text-center text-sm text-zinc-500">
                  No active voice rooms right now.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {liveVoice.rooms.map((r) => (
                    <div key={`${r.spaceId}:${r.channelId}`} className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4 space-y-3">
                      <div className="flex items-center gap-3">
                        <Avatar src={r.spaceIconUrl} name={r.spaceName} size="md" />
                        <div className="min-w-0 flex-1">
                          <h4 className="truncate text-sm font-semibold text-white">{r.spaceName}</h4>
                          <p className="text-xs text-emerald-400">#{r.channelName} · {r.participants.length} live</p>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        {r.participants.map((p) => (
                          <div key={p.userId} className="flex items-center gap-2 rounded-lg bg-zinc-900/70 px-2.5 py-1.5 text-xs">
                            <Avatar src={p.avatarUrl} name={p.name || p.username} />
                            <button
                              type="button"
                              onClick={() => setInspectedUserId(p.userId)}
                              className="flex-1 truncate text-left text-zinc-200 hover:text-indigo-300"
                            >
                              {p.name || p.username}
                            </button>
                            <button
                              type="button"
                              title={p.muted ? 'Server unmute' : 'Server mute'}
                              onClick={async () => {
                                try {
                                  await adminApi.moderateVoice({
                                    spaceId: r.spaceId,
                                    channelId: r.channelId,
                                    userId: p.userId,
                                    serverMuted: !p.muted,
                                  });
                                  notify(`${p.muted ? 'Unmuted' : 'Muted'} ${p.name || p.username}`);
                                  void loadTab();
                                } catch (err) {
                                  notify(err instanceof Error ? err.message : 'Mute failed', 'err');
                                }
                              }}
                              className={`rounded p-1 hover:bg-zinc-800 ${p.muted ? 'text-amber-400' : 'text-zinc-400'}`}
                            >
                              <MicOff className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title={p.deafened ? 'Server undeafen' : 'Server deafen'}
                              onClick={async () => {
                                try {
                                  await adminApi.moderateVoice({
                                    spaceId: r.spaceId,
                                    channelId: r.channelId,
                                    userId: p.userId,
                                    serverDeafened: !p.deafened,
                                  });
                                  notify(`${p.deafened ? 'Undeafened' : 'Deafened'} ${p.name || p.username}`);
                                  void loadTab();
                                } catch (err) {
                                  notify(err instanceof Error ? err.message : 'Deafen failed', 'err');
                                }
                              }}
                              className={`rounded p-1 hover:bg-zinc-800 ${p.deafened ? 'text-rose-400' : 'text-zinc-400'}`}
                            >
                              <VolumeX className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Kick from voice channel"
                              onClick={async () => {
                                try {
                                  await adminApi.kickVoice({
                                    spaceId: r.spaceId,
                                    channelId: r.channelId,
                                    userId: p.userId,
                                  });
                                  notify(`Kicked ${p.name || p.username} from voice`);
                                  void loadTab();
                                } catch (err) {
                                  notify(err instanceof Error ? err.message : 'Kick failed', 'err');
                                }
                              }}
                              className="rounded p-1 text-rose-400 hover:bg-rose-500/15"
                            >
                              <UserX className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* SYSTEM HEALTH */}
          {tab === 'health' && health && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  Live latency monitor · polling every 5s (last 30 samples)
                </span>
                <span className="font-mono text-[11px] text-zinc-500">
                  Checked {new Date(health.checkedAt).toLocaleTimeString()}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {health.services.map((s) => {
                  const hist = latencyHistory[s.name] || [{ ts: 'now', ms: s.latencyMs, status: s.status }];
                  const maxMs = Math.max(20, ...hist.map((h) => h.ms));
                  const avgMs = Math.round(hist.reduce((acc, h) => acc + h.ms, 0) / hist.length);
                  const peakMs = Math.max(...hist.map((h) => h.ms));
                  return (
                    <div key={s.name} className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{s.name}</p>
                          <p className="text-[11px] text-zinc-500 mt-0.5 font-mono">
                            HTTP {s.httpCode ?? '—'} · <span className="text-zinc-200">{s.latencyMs}ms</span> · avg {avgMs}ms · peak {peakMs}ms
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            s.status === 'healthy'
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                              : s.status === 'degraded'
                              ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                              : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                          }`}
                        >
                          {s.status}
                        </span>
                      </div>

                      {/* Animated per-service latency bars */}
                      <div className="flex items-end gap-[3px] h-14 pt-2 border-t border-zinc-800/60">
                        {Array.from({ length: Math.max(0, 30 - hist.length) }).map((_, idx) => (
                          <div key={`pad-${idx}`} className="flex-1 h-1 rounded-sm bg-zinc-800/50" />
                        ))}
                        {hist.map((pt, idx) => {
                          const heightPct = Math.max(10, Math.round((pt.ms / maxMs) * 100));
                          const barColor =
                            pt.status === 'down' || pt.ms > 1000
                              ? 'bg-rose-500'
                              : pt.ms >= 500
                              ? 'bg-amber-400'
                              : 'bg-emerald-400';
                          return (
                            <div
                              key={`${pt.ts}-${idx}`}
                              title={`${pt.ts}: ${pt.ms}ms (${pt.status})`}
                              className={`flex-1 rounded-t-sm transition-all duration-300 ${barColor}`}
                              style={{ height: `${heightPct}%` }}
                            />
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5">
                <h3 className="text-sm font-semibold text-white mb-3">Redis Telemetry</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="rounded-xl bg-zinc-900/60 p-3">
                    <p className="text-zinc-500">Status</p>
                    <p className="text-sm font-semibold text-emerald-400 mt-1 uppercase">{health.redis.status}</p>
                  </div>
                  <div className="rounded-xl bg-zinc-900/60 p-3">
                    <p className="text-zinc-500">Memory Used</p>
                    <p className="text-sm font-semibold text-white mt-1">{health.redis.usedMemoryHuman}</p>
                  </div>
                  <div className="rounded-xl bg-zinc-900/60 p-3">
                    <p className="text-zinc-500">Total Keys</p>
                    <p className="text-sm font-semibold text-white mt-1">{health.redis.dbSize}</p>
                  </div>
                  <div className="rounded-xl bg-zinc-900/60 p-3">
                    <p className="text-zinc-500">Clients</p>
                    <p className="text-sm font-semibold text-white mt-1">{health.redis.connectedClients}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ACQUISITION & FUNNEL */}
          {tab === 'acquisition' && (
            <AcquisitionPanel onOpenSpace={(id) => setInspectedSpaceId(id)} notify={notify} />
          )}

          {/* CHAT GRAPH, DEVICE/OS SHARE % & USER LAST ACTIVE */}
          {tab === 'insights' && (
            <InsightsPanel onOpenUser={(id) => setInspectedUserId(id)} notify={notify} />
          )}

          {/* REPORTS & SAFETY QUEUE */}
          {tab === 'reports' && (
            <ReportsPanel onOpenUser={(id) => setInspectedUserId(id)} notify={notify} />
          )}

          {/* ANNOUNCEMENTS & BANNERS */}
          {tab === 'announcements' && <AnnouncementsPanel notify={notify} />}

          {/* OPS, BOT ABUSE, FLAGS, RBAC */}
          {tab === 'ops' && <OpsPanel notify={notify} />}

          {/* CRYSTEL PLANS */}
          {tab === 'reels_ml' && <ReelsMlPanel notify={notify} />}

          {tab === 'plans' && <PlansPanel notify={notify} />}

          {/* PLATFORM CONFIG */}
          {tab === 'config' && <ConfigPanel notify={notify} />}

          {/* AUDIT LOGS */}
          {tab === 'audit' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
                  <input
                    value={auditQuery}
                    onChange={(e) => setAuditQuery(e.target.value)}
                    placeholder="Filter action, target ID, or admin…"
                    className="w-full rounded-xl border border-zinc-800 bg-[#0c0c10] pl-8 pr-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
                  />
                </div>
                <input
                  value={auditActor}
                  onChange={(e) => setAuditActor(e.target.value)}
                  placeholder="Actor username…"
                  className="w-40 rounded-xl border border-zinc-800 bg-[#0c0c10] px-3 py-2 text-xs text-white outline-none"
                />
                <select
                  value={auditTargetType}
                  onChange={(e) => setAuditTargetType(e.target.value)}
                  className="rounded-xl border border-zinc-800 bg-[#0c0c10] px-3 py-2 text-xs text-zinc-200 outline-none"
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
                <button
                  type="button"
                  onClick={() => adminApi.downloadCsv('audit-logs').catch(() => notify('Export failed', 'err'))}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-[#0c0c10] px-3 py-2 text-xs text-zinc-200 hover:bg-zinc-900"
                >
                  <Download className="h-3.5 w-3.5" /> Export CSV
                </button>
              </div>
              <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="text-left text-zinc-500 border-b border-zinc-800">
                      <th className="p-3">Time</th>
                      <th className="p-3">Admin</th>
                      <th className="p-3">Action</th>
                      <th className="p-3">Target</th>
                      <th className="p-3">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/60">
                    {auditLogs.map((l) => (
                      <tr
                        key={l.id}
                        onClick={() => setSelectedAuditLog(l)}
                        className="hover:bg-zinc-900/50 cursor-pointer"
                      >
                        <td className="p-3 text-zinc-500 whitespace-nowrap">{formatDate(l.createdAt)}</td>
                        <td className="p-3 text-white font-medium">@{l.actorUsername}</td>
                        <td className="p-3">
                          <span className="rounded bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 font-mono text-[10px] text-indigo-300">
                            {l.action}
                          </span>
                        </td>
                        <td className="p-3 font-mono text-[11px] text-zinc-400">
                          {l.targetType}:{l.targetId}
                        </td>
                        <td className="p-3 font-mono text-[10px] text-zinc-500 max-w-xs truncate">
                          {Object.keys(l.details || {}).length ? JSON.stringify(l.details) : '—'}
                        </td>
                      </tr>
                    ))}
                    {auditLogs.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-zinc-500">
                          No audit logs recorded yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Audit Log JSON Diff / Detail Drawer */}
      {selectedAuditLog && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px]"
          onClick={() => setSelectedAuditLog(null)}
        >
          <aside
            className="w-full max-w-lg h-full overflow-y-auto border-l border-zinc-800 bg-[#09090d] p-5 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-zinc-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white font-mono">{selectedAuditLog.action}</h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  by @{selectedAuditLog.actorUsername} · {formatDate(selectedAuditLog.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAuditLog(null)}
                className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#0c0c10] border border-zinc-800 p-3">
                <p className="text-[10px] text-zinc-500 uppercase">Target</p>
                <p className="font-mono text-white mt-1 break-all">
                  {selectedAuditLog.targetType}:{selectedAuditLog.targetId}
                </p>
              </div>
              <div className="rounded-xl bg-[#0c0c10] border border-zinc-800 p-3">
                <p className="text-[10px] text-zinc-500 uppercase">IP Address</p>
                <p className="font-mono text-white mt-1">{selectedAuditLog.ip || '—'}</p>
              </div>
            </div>
            <div className="rounded-xl bg-[#0c0c10] border border-zinc-800 p-3 space-y-2">
              <p className="text-[10px] font-semibold text-zinc-500 uppercase">Event Payload (JSON)</p>
              <pre className="text-[11px] font-mono text-emerald-300 overflow-x-auto whitespace-pre-wrap break-all">
                {JSON.stringify(selectedAuditLog.details ?? {}, null, 2)}
              </pre>
            </div>
          </aside>
        </div>
      )}

      {/* Global Command Palette (⌘K / Ctrl+K) */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        tabs={NAV_ITEMS.map((n) => ({ id: n.id, label: n.label }))}
        onSelectTab={(id) => setTab(id as TabId)}
        onSelectUser={(uid) => setInspectedUserId(uid)}
        onSelectSpace={(sid) => setInspectedSpaceId(sid)}
      />

      {/* User 360° Inspector Drawer */}
      <UserInspector
        userId={inspectedUserId}
        onClose={() => setInspectedUserId(null)}
        onChanged={() => void loadTab()}
        onOpenSpace={(sid) => {
          setInspectedUserId(null);
          setInspectedSpaceId(sid);
        }}
        notify={notify}
      />

      {/* Space 360° Inspector Drawer */}
      <SpaceInspector
        spaceId={inspectedSpaceId}
        onClose={() => setInspectedSpaceId(null)}
        onChanged={() => void loadTab()}
        onOpenUser={(uid) => {
          setInspectedSpaceId(null);
          setInspectedUserId(uid);
        }}
        notify={notify}
      />

      {/* Typed Confirmation Modal */}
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
