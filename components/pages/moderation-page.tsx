'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Eye, Heart, MessageSquare, RotateCcw, Search, Trash2 } from 'lucide-react';
import { adminApi, type ContentItem } from '@/lib/admin-api';
import { useAdmin } from '@/components/admin-shell';
import { Avatar, formatDate, PageHeader, PageLoading } from '@/components/ui-bits';

export function ModerationPage() {
  const { notify, openUser, refreshTick } = useAdmin();
  const [type, setType] = useState<'posts' | 'reels'>('posts');
  const [q, setQ] = useState('');
  const [showDeleted, setShowDeleted] = useState(false);
  const [items, setItems] = useState<ContentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await adminApi.getContent({ type, q, showDeleted });
      setItems(res.items);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load content', 'err');
    } finally {
      setLoading(false);
    }
  }, [type, q, showDeleted, notify]);

  useEffect(() => {
    void load();
  }, [load, refreshTick]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Content Moderation"
        description="Browse, remove, or restore published posts and reels."
        actions={
          <div className="inline-flex rounded-md border border-zinc-800 bg-zinc-950 p-0.5 gap-0.5">
            {(['posts', 'reels'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`px-3 py-1 rounded text-xs font-medium capitalize ${
                  type === t ? 'bg-zinc-800 text-white' : 'text-zinc-500 hover:text-zinc-200'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-2 h-3.5 w-3.5 text-zinc-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search ${type}…`}
            className="w-full rounded-md border border-zinc-800 bg-[#101013] pl-8 pr-3 py-1.5 text-xs text-white outline-none focus:border-zinc-600"
          />
        </div>
        <label className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
          <input type="checkbox" checked={showDeleted} onChange={(e) => setShowDeleted(e.target.checked)} />
          Include deleted
        </label>
      </div>

      {loading ? (
        <PageLoading />
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-[#101013] p-10 text-center text-xs text-zinc-500">
          No {type} found.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {items.map((item) => (
            <div
              key={item.id}
              className={`rounded-lg border p-3.5 flex flex-col justify-between gap-3 ${
                item.deleted ? 'border-rose-500/30 bg-rose-950/10' : 'border-zinc-800/80 bg-[#101013]'
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => openUser(item.author.userId)} className="flex items-center gap-2 min-w-0 flex-1 text-left">
                    <Avatar src={item.author.avatarUrl} name={item.author.name || item.author.username} />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-white hover:underline">{item.author.name || item.author.username}</p>
                      <p className="text-[10px] text-zinc-500">{formatDate(item.createdAt)}</p>
                    </div>
                  </button>
                  {item.deleted && (
                    <span className="rounded bg-rose-500/15 border border-rose-500/30 px-1.5 py-0.5 text-[10px] text-rose-300">Deleted</span>
                  )}
                </div>
                {item.mediaUrl && (
                  <img src={item.mediaUrl} alt="" className="h-44 w-full rounded-md object-cover bg-black border border-zinc-800" />
                )}
                {item.text && <p className="text-xs text-zinc-300 line-clamp-3">{item.text}</p>}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-zinc-800/70">
                <div className="flex items-center gap-3 text-[11px] text-zinc-500 tabular-nums">
                  <span className="inline-flex items-center gap-1"><Heart className="h-3 w-3" /> {item.likeCount}</span>
                  <span className="inline-flex items-center gap-1"><MessageSquare className="h-3 w-3" /> {item.commentCount}</span>
                  {item.type === 'reels' && <span className="inline-flex items-center gap-1"><Eye className="h-3 w-3" /> {item.viewCount}</span>}
                </div>
                {item.deleted ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.restoreContent(item.type, item.id);
                      notify('Content restored');
                      void load();
                    }}
                    className="inline-flex items-center gap-1 rounded border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] text-emerald-300"
                  >
                    <RotateCcw className="h-3 w-3" /> Restore
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      await adminApi.deleteContent(item.type, item.id);
                      notify('Content removed');
                      void load();
                    }}
                    className="inline-flex items-center gap-1 rounded border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] text-rose-300"
                  >
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
