'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { MicOff, UserX, VolumeX } from 'lucide-react';
import { adminApi, type LiveVoiceResponse, type SpacesAnalyticsResponse } from '@/lib/admin-api';
import { useAdmin } from '@/components/admin-shell';
import { Avatar, MetricCard, PageHeader, PageLoading } from '@/components/ui-bits';

export function VoicePage() {
  const { notify, openUser, openSpace, refreshTick } = useAdmin();
  const [live, setLive] = useState<LiveVoiceResponse | null>(null);
  const [spaceStats, setSpaceStats] = useState<SpacesAnalyticsResponse | null>(null);

  const load = useCallback(async () => {
    try {
      const [lv, sp] = await Promise.all([
        adminApi.getLiveVoice(),
        adminApi.getSpacesAnalytics(30).catch(() => null),
      ]);
      setLive(lv);
      setSpaceStats(sp);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load voice status', 'err');
    }
  }, [notify]);

  useEffect(() => {
    void load();
    const t = setInterval(load, 8000);
    return () => clearInterval(t);
  }, [load, refreshTick]);

  if (!live) return <PageLoading />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live Voice & Moderation"
        description="Real-time active rooms with server-mute, deafen, and kick controls."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <MetricCard label="Participants Live" value={live.totalParticipants} />
        <MetricCard label="Active Rooms" value={live.rooms.length} />
        <MetricCard label="Voice Minutes (30d)" value={`${spaceStats?.totals.voiceMinutes ?? 0}m`} />
        <MetricCard label="Voice Channels" value={spaceStats?.totals.voiceChannels ?? '—'} />
      </div>

      {live.rooms.length === 0 ? (
        <div className="rounded-lg border border-zinc-800 bg-[#101013] p-12 text-center text-xs text-zinc-500">
          No active voice rooms right now. Auto-polls every 8s.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {live.rooms.map((r) => (
            <div key={`${r.spaceId}:${r.channelId}`} className="rounded-lg border border-zinc-800/80 bg-[#101013] p-4 space-y-3">
              <button type="button" onClick={() => openSpace(r.spaceId)} className="flex items-center gap-3 text-left w-full">
                <Avatar src={r.spaceIconUrl} name={r.spaceName} size="md" />
                <div className="min-w-0 flex-1">
                  <h4 className="truncate text-xs font-semibold text-white">{r.spaceName}</h4>
                  <p className="text-[11px] text-emerald-400">#{r.channelName} · {r.participants.length} live</p>
                </div>
              </button>
              <div className="space-y-1.5">
                {r.participants.map((p) => (
                  <div key={p.userId} className="flex items-center gap-2 rounded-md bg-zinc-950/70 border border-zinc-800/60 px-2.5 py-1.5 text-xs">
                    <Avatar src={p.avatarUrl} name={p.name || p.username} />
                    <button type="button" onClick={() => openUser(p.userId)} className="flex-1 truncate text-left text-zinc-200 hover:underline">
                      {p.name || p.username}
                    </button>
                    <button
                      type="button"
                      title={p.muted ? 'Server unmute' : 'Server mute'}
                      onClick={async () => {
                        try {
                          await adminApi.moderateVoice({ spaceId: r.spaceId, channelId: r.channelId, userId: p.userId, serverMuted: !p.muted });
                          notify(`${p.muted ? 'Unmuted' : 'Muted'} ${p.name || p.username}`);
                          void load();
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
                          await adminApi.moderateVoice({ spaceId: r.spaceId, channelId: r.channelId, userId: p.userId, serverDeafened: !p.deafened });
                          notify(`${p.deafened ? 'Undeafened' : 'Deafened'} ${p.name || p.username}`);
                          void load();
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
                      title="Kick from voice"
                      onClick={async () => {
                        try {
                          await adminApi.kickVoice({ spaceId: r.spaceId, channelId: r.channelId, userId: p.userId });
                          notify(`Kicked ${p.name || p.username}`);
                          void load();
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
  );
}
