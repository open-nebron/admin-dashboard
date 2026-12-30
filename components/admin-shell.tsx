'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Bot,
  Brain,
  Command,
  ExternalLink,
  FileText,
  Flag,
  Gem,
  HardDrive,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Megaphone,
  Menu,
  RefreshCw,
  ScrollText,
  Server,
  SlidersHorizontal,
  Target,
  TrendingUp,
  Users,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import { adminApi, WEB_URL, type AdminRole, type AdminUser } from '@/lib/admin-api';
import { CommandPalette } from '@/components/command-palette';
import { UserInspector } from '@/components/user-inspector';
import { SpaceInspector } from '@/components/space-inspector';

export interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: 'Overview',
    items: [{ href: '/', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    title: 'Insights',
    items: [
      { href: '/insights', label: 'Chat & Devices', icon: BarChart3 },
      { href: '/analytics', label: 'Growth & Content', icon: TrendingUp },
      { href: '/acquisition', label: 'Acquisition', icon: Target },
      { href: '/social', label: 'Media & Social', icon: HardDrive },
      { href: '/reels-ml', label: 'Reels ML', icon: Brain },
    ],
  },
  {
    title: 'Management',
    items: [
      { href: '/users', label: 'Users', icon: Users },
      { href: '/spaces', label: 'Spaces & Voice', icon: Layers },
      { href: '/voice', label: 'Live Voice', icon: Volume2 },
      { href: '/bots', label: 'Bots & Apps', icon: Bot },
    ],
  },
  {
    title: 'Trust & Safety',
    items: [
      { href: '/reports', label: 'Reports Queue', icon: Flag },
      { href: '/moderation', label: 'Content Mod', icon: FileText },
      { href: '/announcements', label: 'Announcements', icon: Megaphone },
    ],
  },
  {
    title: 'System',
    items: [
      { href: '/plans', label: 'Crystel Plans', icon: Gem },
      { href: '/health', label: 'System Health', icon: Server },
      { href: '/ops', label: 'Ops & RBAC', icon: Wrench },
      { href: '/config', label: 'Platform Config', icon: SlidersHorizontal },
      { href: '/audit', label: 'Audit Logs', icon: ScrollText },
    ],
  },
];

export const FLAT_NAV = NAV_SECTIONS.flatMap((s) => s.items);

interface AdminContextValue {
  admin: AdminUser;
  role: AdminRole;
  notify: (text: string, tone?: 'ok' | 'err') => void;
  openUser: (userId: string) => void;
  openSpace: (spaceId: string) => void;
  refreshTick: number;
  triggerRefresh: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used within AdminShell');
  return ctx;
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

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [role, setRole] = useState<AdminRole>('super_admin');
  const [authLoading, setAuthLoading] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [autoRefreshSec, setAutoRefreshSec] = useState<0 | 10 | 30 | 60>(0);
  const [refreshTick, setRefreshTick] = useState(0);
  const [toast, setToast] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [inspectedUserId, setInspectedUserId] = useState<string | null>(null);
  const [inspectedSpaceId, setInspectedSpaceId] = useState<string | null>(null);

  const notify = useCallback((text: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ text, tone });
    setTimeout(() => setToast((cur) => (cur?.text === text ? null : cur)), 3200);
  }, []);

  const triggerRefresh = useCallback(() => {
    setRefreshTick((t) => t + 1);
  }, []);

  useEffect(() => {
    adminApi
      .getMe()
      .then((res) => {
        setAdmin(res.admin);
        adminApi.getMyRole().then((r) => setRole(r.role)).catch(() => undefined);
      })
      .catch(() => setAdmin(null))
      .finally(() => setAuthLoading(false));
  }, []);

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

  useEffect(() => {
    if (!admin || autoRefreshSec === 0) return;
    const t = setInterval(triggerRefresh, autoRefreshSec * 1000);
    return () => clearInterval(t);
  }, [admin, autoRefreshSec, triggerRefresh]);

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

  const currentItem = useMemo(
    () => FLAT_NAV.find((n) => (n.href === '/' ? pathname === '/' : pathname.startsWith(n.href))),
    [pathname]
  );

  const ctxValue = useMemo<AdminContextValue | null>(
    () =>
      admin
        ? {
            admin,
            role,
            notify,
            openUser: setInspectedUserId,
            openSpace: setInspectedSpaceId,
            refreshTick,
            triggerRefresh,
          }
        : null,
    [admin, role, notify, refreshTick, triggerRefresh]
  );

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center text-zinc-400 gap-2 text-xs">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading…
      </div>
    );
  }

  if (!admin || !ctxValue) {
    return (
      <div className="min-h-screen bg-[#09090b] flex items-center justify-center p-6">
        <div className="w-full max-w-sm rounded-xl border border-zinc-800 bg-[#101013] p-6 space-y-5">
          <div className="flex items-center gap-3">
            <img src="/icon.png" alt="Nebron" className="h-9 w-9 rounded-lg border border-zinc-800 object-cover" />
            <div>
              <h1 className="text-sm font-semibold text-white">Nebron Admin</h1>
              <p className="text-xs text-zinc-500">Sign in to continue</p>
            </div>
          </div>

          {authError && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleZenuxsLogin}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-zinc-100 hover:bg-white disabled:opacity-60 px-4 py-2.5 text-xs font-semibold text-zinc-950 transition-colors"
          >
            {signingIn && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            Continue with Zenuxs Account
          </button>

          <p className="text-[11px] text-zinc-600">Authorized administrators only.</p>
        </div>
      </div>
    );
  }

  return (
    <AdminContext.Provider value={ctxValue}>
      <div className="flex h-screen overflow-hidden bg-[#09090b] text-zinc-100">
        {toast && (
          <div
            className={`fixed bottom-4 right-4 z-[80] rounded-lg border px-3.5 py-2 text-xs font-medium shadow-xl ${
              toast.tone === 'ok'
                ? 'border-zinc-700 bg-zinc-900 text-zinc-100'
                : 'border-rose-500/40 bg-rose-950/95 text-rose-200'
            }`}
          >
            {toast.text}
          </div>
        )}

        {sidebarOpen && (
          <div className="fixed inset-0 z-30 bg-black/60 md:hidden" onClick={() => setSidebarOpen(false)} />
        )}

        {/* Sidebar */}
        <aside
          className={`fixed inset-y-0 left-0 z-40 w-56 border-r border-zinc-800/80 bg-[#0b0b0e] flex flex-col transition-transform md:static md:translate-x-0 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="h-12 flex items-center justify-between px-3.5 border-b border-zinc-800/80 shrink-0">
            <Link href="/" className="flex items-center gap-2 min-w-0">
              <img src="/icon.png" alt="Nebron" className="h-6 w-6 rounded-md object-cover border border-zinc-800" />
              <span className="text-xs font-semibold text-white tracking-tight truncate">Nebron Admin</span>
            </Link>
            <button
              type="button"
              className="md:hidden p-1 text-zinc-400 hover:text-white"
              onClick={() => setSidebarOpen(false)}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-4">
            {NAV_SECTIONS.map((section) => (
              <div key={section.title} className="space-y-0.5">
                <p className="px-2.5 pb-1 text-[10px] font-medium uppercase tracking-wider text-zinc-600">
                  {section.title}
                </p>
                {section.items.map((item) => {
                  const Icon = item.icon;
                  const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setSidebarOpen(false)}
                      className={`flex items-center gap-2 rounded-md px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                        active
                          ? 'bg-zinc-800/90 text-white'
                          : 'text-zinc-400 hover:bg-zinc-900/80 hover:text-zinc-200'
                      }`}
                    >
                      <Icon className={`h-3.5 w-3.5 shrink-0 ${active ? 'text-white' : 'text-zinc-500'}`} />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          <div className="border-t border-zinc-800/80 p-2.5 space-y-2 shrink-0">
            <div className="flex items-center gap-2 px-1">
              {admin.avatarUrl ? (
                <img src={admin.avatarUrl} alt="" className="h-7 w-7 rounded-full object-cover border border-zinc-800 shrink-0" />
              ) : (
                <div className="h-7 w-7 rounded-full bg-zinc-800 flex items-center justify-center text-[10px] font-semibold text-zinc-300 shrink-0">
                  {(admin.name || admin.username).slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-medium text-white">{admin.name || admin.username}</p>
                <p className="truncate text-[10px] text-zinc-500 font-mono">{role}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={async () => {
                await adminApi.logout();
                setAdmin(null);
              }}
              className="w-full flex items-center justify-center gap-1.5 rounded-md border border-zinc-800 hover:bg-zinc-900 px-2.5 py-1.5 text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors"
            >
              <LogOut className="h-3 w-3" /> Sign out
            </button>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          <header className="h-12 shrink-0 border-b border-zinc-800/80 bg-[#0b0b0e] flex items-center justify-between px-4 gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="md:hidden p-1 rounded text-zinc-400 hover:bg-zinc-800"
              >
                <Menu className="h-4 w-4" />
              </button>
              <h1 className="text-[13px] font-semibold text-white truncate">
                {currentItem?.label || 'Admin'}
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCmdOpen(true)}
                className="hidden sm:inline-flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-400"
              >
                <Command className="h-3 w-3" />
                <span>Jump to…</span>
                <kbd className="rounded bg-zinc-800/90 px-1 text-[9px] font-mono text-zinc-400">⌘K</kbd>
              </button>

              <select
                value={autoRefreshSec}
                onChange={(e) => setAutoRefreshSec(Number(e.target.value) as 0 | 10 | 30 | 60)}
                className="rounded-md border border-zinc-800 bg-zinc-950 px-2 py-1 text-[11px] text-zinc-300 outline-none"
                title="Auto-refresh interval"
              >
                <option value={0}>Manual</option>
                <option value={10}>10s</option>
                <option value={30}>30s</option>
                <option value={60}>60s</option>
              </select>

              <button
                type="button"
                onClick={triggerRefresh}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-200"
                title="Refresh current page"
              >
                <RefreshCw className="h-3 w-3" />
                <span className="hidden sm:inline">Refresh</span>
              </button>

              <a
                href={WEB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden lg:inline-flex items-center gap-1 rounded-md border border-zinc-800 hover:bg-zinc-900 px-2 py-1 text-[11px] text-zinc-400 hover:text-zinc-200"
                title="Open app.nebron.live"
              >
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </header>

          <main className="flex-1 overflow-y-auto px-4 py-5 sm:px-6 max-w-[1440px] w-full mx-auto">
            {children}
          </main>
        </div>

        <CommandPalette
          open={cmdOpen}
          onClose={() => setCmdOpen(false)}
          tabs={FLAT_NAV.map((n) => ({ id: n.href, label: n.label }))}
          onSelectTab={(href) => router.push(href)}
          onSelectUser={(uid) => setInspectedUserId(uid)}
          onSelectSpace={(sid) => setInspectedSpaceId(sid)}
        />

        <UserInspector
          userId={inspectedUserId}
          onClose={() => setInspectedUserId(null)}
          onChanged={triggerRefresh}
          onOpenSpace={(sid) => {
            setInspectedUserId(null);
            setInspectedSpaceId(sid);
          }}
          notify={notify}
        />

        <SpaceInspector
          spaceId={inspectedSpaceId}
          onClose={() => setInspectedSpaceId(null)}
          onChanged={triggerRefresh}
          onOpenUser={(uid) => {
            setInspectedSpaceId(null);
            setInspectedUserId(uid);
          }}
          notify={notify}
        />
      </div>
    </AdminContext.Provider>
  );
}
