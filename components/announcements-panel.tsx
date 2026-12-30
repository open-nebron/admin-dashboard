'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Megaphone, Trash2 } from 'lucide-react';
import { adminApi, type AnnouncementItem } from '@/lib/admin-api';

const SEVERITY_STYLE: Record<AnnouncementItem['severity'], string> = {
  info: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-200',
  warning: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
  critical: 'border-rose-500/30 bg-rose-500/10 text-rose-200',
  release: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
};

export function AnnouncementsPanel({
  notify,
}: {
  notify: (msg: string, tone?: 'ok' | 'err') => void;
}) {
  const [items, setItems] = useState<AnnouncementItem[]>([]);
  const [loading, setLoading] = useState(false);

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [severity, setSeverity] = useState<AnnouncementItem['severity']>('info');
  const [audience, setAudience] = useState<AnnouncementItem['audience']>('all');
  const [dismissible, setDismissible] = useState(true);
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems((await adminApi.getAnnouncements()).announcements);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load announcements', 'err');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void load();
  }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setSaving(true);
    try {
      await adminApi.createAnnouncement({
        title: title.trim(),
        message: message.trim(),
        severity,
        audience,
        dismissible,
        ctaLabel: ctaLabel.trim() || undefined,
        ctaUrl: ctaUrl.trim() || undefined,
        expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
      });
      setTitle('');
      setMessage('');
      setCtaLabel('');
      setCtaUrl('');
      setExpiresAt('');
      notify('Announcement published & cached in Redis');
      void load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Publish failed', 'err');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-indigo-400" />
          <h3 className="text-sm font-semibold text-white">Broadcast New Banner</h3>
          <span className="ml-auto font-mono text-[10px] text-zinc-500">GET /public/announcements</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Banner title (e.g. Scheduled Maintenance)"
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value as AnnouncementItem['severity'])}
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 outline-none"
            >
              <option value="info">Info</option>
              <option value="release">Release</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
            </select>
            <select
              value={audience}
              onChange={(e) => setAudience(e.target.value as AnnouncementItem['audience'])}
              className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 outline-none"
            >
              <option value="all">All Platforms</option>
              <option value="web">Web</option>
              <option value="desktop">Desktop</option>
              <option value="mobile">Mobile</option>
              <option value="admins">Admins Only</option>
            </select>
          </div>
        </div>

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={2}
          placeholder="Message shown to users…"
          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none focus:border-indigo-500"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <input
            value={ctaLabel}
            onChange={(e) => setCtaLabel(e.target.value)}
            placeholder="CTA Label (optional)"
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none"
          />
          <input
            value={ctaUrl}
            onChange={(e) => setCtaUrl(e.target.value)}
            placeholder="CTA URL (optional)"
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white outline-none"
          />
          <input
            type="datetime-local"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            className="rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-200 outline-none"
          />
        </div>

        {/* Live Preview */}
        {(title || message) && (
          <div className={`rounded-xl border px-3.5 py-2.5 text-xs flex items-center justify-between gap-3 ${SEVERITY_STYLE[severity]}`}>
            <div className="min-w-0">
              <p className="font-semibold truncate">{title || 'Banner Title'}</p>
              <p className="opacity-85 truncate">{message || 'Banner message preview'}</p>
            </div>
            {ctaLabel && (
              <span className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold">
                {ctaLabel}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-xs text-zinc-400">
            <input type="checkbox" checked={dismissible} onChange={(e) => setDismissible(e.target.checked)} />
            Allow users to dismiss
          </label>
          <button
            type="submit"
            disabled={saving || !title.trim() || !message.trim()}
            className="rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 px-4 py-2 text-xs font-semibold text-white"
          >
            {saving ? 'Publishing…' : 'Publish Banner'}
          </button>
        </div>
      </form>

      {/* Active & Past Banners */}
      <div className="space-y-2.5">
        {loading && items.length === 0 ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-zinc-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading banners…
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-zinc-800 bg-[#0c0c10] p-8 text-center text-xs text-zinc-500">
            No announcements published yet.
          </div>
        ) : (
          items.map((a) => (
            <div
              key={a.id}
              className={`rounded-2xl border p-4 flex flex-wrap items-start justify-between gap-3 ${
                a.active ? SEVERITY_STYLE[a.severity] : 'border-zinc-800 bg-[#0c0c10] text-zinc-400 opacity-75'
              }`}
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-semibold">{a.title}</h4>
                  <span className="rounded bg-black/25 px-1.5 py-0.5 text-[10px] uppercase">{a.severity}</span>
                  <span className="rounded bg-black/25 px-1.5 py-0.5 text-[10px] uppercase">{a.audience}</span>
                  {!a.active && <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px]">Paused</span>}
                </div>
                <p className="text-xs opacity-90">{a.message}</p>
                <p className="text-[10px] opacity-70">
                  by @{a.createdBy || 'admin'}
                  {a.expiresAt ? ` · expires ${new Date(a.expiresAt).toLocaleString()}` : ' · no expiry'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await adminApi.toggleAnnouncement(a.id, !a.active);
                    notify(a.active ? 'Banner paused' : 'Banner activated');
                    void load();
                  }}
                  className="rounded-xl border border-white/15 bg-black/25 hover:bg-black/40 px-3 py-1.5 text-[11px] font-medium"
                >
                  {a.active ? 'Pause' : 'Activate'}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await adminApi.deleteAnnouncement(a.id);
                    notify('Banner deleted');
                    void load();
                  }}
                  className="rounded-xl border border-rose-500/30 bg-rose-500/15 hover:bg-rose-500/25 p-1.5 text-rose-200"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
