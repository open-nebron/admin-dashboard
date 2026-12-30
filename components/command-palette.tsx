'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Flag, Hash, Layers, Loader2, Search, User, X } from 'lucide-react';
import { adminApi, type GlobalSearchResponse } from '@/lib/admin-api';

interface NavTabItem {
  id: string;
  label: string;
}

export function CommandPalette({
  open,
  onClose,
  tabs,
  onSelectTab,
  onSelectUser,
  onSelectSpace,
}: {
  open: boolean;
  onClose: () => void;
  tabs: NavTabItem[];
  onSelectTab: (tabId: string) => void;
  onSelectUser: (userId: string) => void;
  onSelectSpace: (spaceId: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<GlobalSearchResponse | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setResults(null);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const q = query.trim();
    if (!q) {
      setResults(null);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const t = setTimeout(() => {
      adminApi
        .globalSearch(q)
        .then((res) => {
          if (!cancelled) setResults(res);
        })
        .catch(() => {
          if (!cancelled) setResults({ users: [], spaces: [], bots: [], reports: [] });
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [open, query]);

  const matchedTabs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tabs;
    return tabs.filter((t) => t.label.toLowerCase().includes(q) || t.id.toLowerCase().includes(q));
  }, [tabs, query]);

  if (!open) return null;

  const hasRemote =
    results &&
    (results.users.length > 0 ||
      results.spaces.length > 0 ||
      results.bots.length > 0 ||
      results.reports.length > 0);

  return (
    <div
      className="fixed inset-0 z-[65] flex items-start justify-center bg-black/75 backdrop-blur-sm pt-[12vh] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-lg border border-zinc-800 bg-[#101013] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-zinc-800/80 px-4 py-3">
          <Search className="h-4 w-4 text-zinc-500 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to tab, user, space, bot, or report…"
            className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-indigo-400 shrink-0" />}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-500 hover:bg-zinc-900 hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {matchedTabs.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Navigation
              </p>
              <div className="space-y-0.5">
                {matchedTabs.slice(0, 8).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(t.id);
                      onClose();
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs text-zinc-200 hover:bg-zinc-900"
                  >
                    <Hash className="h-3.5 w-3.5 text-zinc-500" />
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.users.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Users
              </p>
              <div className="space-y-0.5">
                {results.users.map((u) => (
                  <button
                    key={u.userId}
                    type="button"
                    onClick={() => {
                      onSelectUser(u.userId);
                      onClose();
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs text-zinc-200 hover:bg-zinc-900"
                  >
                    {u.avatarUrl ? (
                      <img src={u.avatarUrl} alt="" className="h-6 w-6 rounded-full object-cover border border-zinc-800" />
                    ) : (
                      <User className="h-4 w-4 text-indigo-400" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-white">{u.name || u.username}</p>
                      <p className="truncate text-[10px] text-zinc-500">@{u.username}</p>
                    </div>
                    {u.isBanned && (
                      <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] text-rose-300">Banned</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.spaces.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Spaces
              </p>
              <div className="space-y-0.5">
                {results.spaces.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      onSelectSpace(s.id);
                      onClose();
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs text-zinc-200 hover:bg-zinc-900"
                  >
                    {s.iconUrl ? (
                      <img src={s.iconUrl} alt="" className="h-6 w-6 rounded-full object-cover border border-zinc-800" />
                    ) : (
                      <Layers className="h-4 w-4 text-emerald-400" />
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-white">{s.name}</p>
                      <p className="text-[10px] text-zinc-500">{s.memberCount} members</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.bots.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Bots
              </p>
              <div className="space-y-0.5">
                {results.bots.map((b) => (
                  <button
                    key={b.botId}
                    type="button"
                    onClick={() => {
                      onSelectTab('/bots');
                      onClose();
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs text-zinc-200 hover:bg-zinc-900"
                  >
                    <Bot className="h-4 w-4 text-sky-400" />
                    <span className="truncate flex-1">{b.name}</span>
                    {b.disabled && (
                      <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-[10px] text-rose-300">Disabled</span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {results && results.reports.length > 0 && (
            <div>
              <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                Reports
              </p>
              <div className="space-y-0.5">
                {results.reports.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      onSelectTab('/reports');
                      onClose();
                    }}
                    className="w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs text-zinc-200 hover:bg-zinc-900"
                  >
                    <Flag className="h-4 w-4 text-amber-400" />
                    <span className="truncate flex-1">
                      {r.targetType}: {r.reason}
                    </span>
                    <span className="text-[10px] uppercase text-zinc-500">{r.status}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {query.trim() && !loading && matchedTabs.length === 0 && !hasRemote && (
            <div className="py-10 text-center text-xs text-zinc-500">
              No matches for “{query}”
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-zinc-800/80 px-4 py-2 text-[10px] text-zinc-500">
          <span>Click any result to inspect</span>
          <span className="font-mono">ESC to close</span>
        </div>
      </div>
    </div>
  );
}
