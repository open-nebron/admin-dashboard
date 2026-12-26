'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Loader2,
  RotateCcw,
  Save,
  Upload,
} from 'lucide-react';
import { adminApi, type PlatformConfig } from '@/lib/admin-api';

type SectionKey = keyof PlatformConfig;

interface FieldDef {
  key: string;
  label: string;
  description: string;
  type: 'number' | 'boolean' | 'text' | 'textarea' | 'select';
  unit?: string;
  min?: number;
  max?: number;
  live?: boolean;
  options?: Array<{ value: string; label: string }>;
  placeholder?: string;
}

interface SectionDef {
  id: SectionKey;
  title: string;
  description: string;
  fields: FieldDef[];
}

const desktopOverrideFields = (osLabel: string, primaryLabel: string, primaryPlaceholder: string, altLabel?: string, altPlaceholder?: string, rpmLabel?: string): FieldDef[] => {
  const fields: FieldDef[] = [
    { key: 'enabled', label: `${osLabel} updates enabled`, description: `Disable to pause all update prompts specifically on ${osLabel}.`, type: 'boolean', live: true },
    { key: 'overrideGlobal', label: `Use custom ${osLabel} policy`, description: `When ON, ${osLabel} ignores global Desktop mode/version/notes and uses the fields below.`, type: 'boolean', live: true },
    {
      key: 'mode',
      label: `${osLabel} update mode`,
      description: 'Only used when "Use custom policy" is ON.',
      type: 'select',
      live: true,
      options: [
        { value: 'none', label: 'None (off)' },
        { value: 'optional', label: 'Optional update' },
        { value: 'force', label: 'Force update' },
      ],
    },
    { key: 'latestVersion', label: `${osLabel} latest version`, description: 'Semver target for this OS when overriding global.', type: 'text', placeholder: '1.1.2', live: true },
    { key: 'minSupportedVersion', label: `${osLabel} min supported version`, description: 'Any build below this version on this OS is ALWAYS force-updated.', type: 'text', placeholder: '1.0.0', live: true },
    { key: 'downloadUrl', label: primaryLabel, description: `Primary installer URL for ${osLabel} (also shown on nebron.live/downloads).`, type: 'text', placeholder: primaryPlaceholder, live: true },
  ];
  if (altLabel) {
    fields.push({ key: 'altDownloadUrl', label: altLabel, description: `Secondary installer format for ${osLabel}.`, type: 'text', placeholder: altPlaceholder || '', live: true });
  }
  if (rpmLabel) {
    fields.push({ key: 'rpmDownloadUrl', label: rpmLabel, description: 'Optional Fedora/RHEL RPM package URL.', type: 'text', placeholder: 'https://github.com/.../Nebron-1.1.2-1.x86_64.rpm', live: true });
  }
  fields.push(
    { key: 'title', label: `${osLabel} prompt title`, description: 'Custom modal title when overriding global.', type: 'text', placeholder: `Nebron for ${osLabel} update`, live: true },
    { key: 'message', label: `${osLabel} prompt message`, description: 'Custom summary message when overriding global.', type: 'text', placeholder: 'A new update is ready.', live: true },
    { key: 'releaseNotes', label: `${osLabel} release notes (one per line)`, description: 'Leave empty to fall back to global release notes.', type: 'textarea', placeholder: 'OS-specific bug fixes\nPerformance improvements', live: true },
    { key: 'allowSkipVersion', label: `Allow "Skip this version" on ${osLabel}`, description: 'Only applies in optional mode when overriding global.', type: 'boolean', live: true },
  );
  return fields;
};

const SECTIONS: SectionDef[] = [
  {
    id: 'desktopUpdate',
    title: 'Desktop Updates (Global)',
    description: 'Default optional/force update rules for Windows, Linux, and macOS desktop apps.',
    fields: [
      { key: 'enabled', label: 'Desktop update checks enabled', description: 'Master kill-switch for all desktop update prompts.', type: 'boolean', live: true },
      {
        key: 'mode',
        label: 'Global desktop update mode',
        description: 'Applies to every OS that does not have "Use custom policy" enabled.',
        type: 'select',
        live: true,
        options: [
          { value: 'none', label: 'None (off)' },
          { value: 'optional', label: 'Optional update' },
          { value: 'force', label: 'Force update' },
        ],
      },
      { key: 'latestVersion', label: 'Latest desktop version', description: 'Semver string, e.g. 1.1.2. Builds below this are prompted.', type: 'text', placeholder: '1.1.2', live: true },
      { key: 'minSupportedVersion', label: 'Min supported version', description: 'Any desktop build below this is ALWAYS force-updated.', type: 'text', placeholder: '1.0.0', live: true },
      { key: 'releasesUrl', label: 'All Releases URL', description: 'Fallback GitHub Releases page link.', type: 'text', placeholder: 'https://github.com/open-nebron/desktop-app/releases', live: true },
      { key: 'title', label: 'Prompt title', description: 'Heading displayed in the desktop update modal.', type: 'text', placeholder: 'Desktop update available', live: true },
      { key: 'message', label: 'Prompt message', description: 'Short summary shown below the title.', type: 'text', placeholder: 'A new desktop version is ready.', live: true },
      { key: 'releaseNotes', label: 'Release notes (one per line)', description: 'Shown as bullet points in desktop modals and on /downloads.', type: 'textarea', placeholder: 'Smoother Linux scrolling\nFaster startup', live: true },
      { key: 'forceButtonText', label: 'Update button label', description: 'Primary action button text.', type: 'text', placeholder: 'Update now', live: true },
      { key: 'dismissButtonText', label: 'Dismiss button label', description: 'Secondary button text (optional mode only).', type: 'text', placeholder: 'Later', live: true },
      { key: 'allowSkipVersion', label: 'Allow "Skip this version"', description: 'Lets users hide optional prompts until a newer version ships.', type: 'boolean', live: true },
      { key: 'checkIntervalMinutes', label: 'Check interval', description: 'How often running desktop apps poll for updates.', type: 'number', unit: 'min', min: 1, max: 1440, live: true },
    ],
  },
  {
    id: 'desktopWindows',
    title: 'Desktop · Windows',
    description: 'Windows-specific update rules and installer URLs (.exe / .msi).',
    fields: desktopOverrideFields(
      'Windows',
      'Setup (.exe) URL',
      'https://github.com/open-nebron/desktop-app/releases/download/v1.1.2/Nebron_1.1.2_x64-setup.exe',
      'Installer (.msi) URL',
      'https://github.com/open-nebron/desktop-app/releases/download/v1.1.2/Nebron_1.1.2_x64_en-US.msi'
    ),
  },
  {
    id: 'desktopLinux',
    title: 'Desktop · Linux',
    description: 'Linux-specific update rules and package URLs (.deb / .AppImage / .rpm).',
    fields: desktopOverrideFields(
      'Linux',
      'Debian / Ubuntu (.deb) URL',
      'https://github.com/open-nebron/desktop-app/releases/download/v1.1.2/Nebron_1.1.2_amd64.deb',
      'Universal (.AppImage) URL',
      'https://github.com/open-nebron/desktop-app/releases/download/v1.1.2/Nebron_1.1.2_amd64.AppImage',
      'Fedora / RHEL (.rpm) URL'
    ),
  },
  {
    id: 'desktopMacos',
    title: 'Desktop · macOS',
    description: 'macOS-specific update rules and Universal (.dmg) URL.',
    fields: desktopOverrideFields(
      'macOS',
      'Universal (.dmg) URL',
      'https://github.com/open-nebron/desktop-app/releases/download/v1.1.0/Nebron_1.1.0_universal.dmg'
    ),
  },
  {
    id: 'mobileUpdate',
    title: 'Mobile App Updates',
    description: 'Optional or forced updates for Android & iOS. Web auto-updates on reload.',
    fields: [
      { key: 'enabled', label: 'Update checks enabled', description: 'Master toggle for mobile update prompts.', type: 'boolean', live: true },
      {
        key: 'mode',
        label: 'Update mode',
        description: 'None pauses prompts (min version still forces). Optional lets users dismiss. Force blocks older versions.',
        type: 'select',
        live: true,
        options: [
          { value: 'none', label: 'None (off)' },
          { value: 'optional', label: 'Optional update' },
          { value: 'force', label: 'Force update' },
        ],
      },
      { key: 'latestVersion', label: 'Latest version', description: 'Semver string, e.g. 1.2.0. Users below this see the prompt.', type: 'text', placeholder: '1.0.0', live: true },
      { key: 'minSupportedVersion', label: 'Min supported version', description: 'Any app strictly below this is always force-updated.', type: 'text', placeholder: '1.0.0', live: true },
      { key: 'androidDownloadUrl', label: 'Android APK / Play Store URL', description: 'Opened when Android users tap Update.', type: 'text', placeholder: 'https://drive.zenuxs.in/...', live: true },
      { key: 'iosDownloadUrl', label: 'iOS App Store / TestFlight URL', description: 'Opened when iOS users tap Update.', type: 'text', placeholder: 'https://apps.apple.com/...', live: true },
      { key: 'title', label: 'Prompt title', description: 'Heading displayed in the mobile update modal.', type: 'text', placeholder: 'Update available', live: true },
      { key: 'message', label: 'Prompt message', description: 'Short summary shown below the title.', type: 'text', placeholder: 'A new version is ready.', live: true },
      { key: 'releaseNotes', label: 'Release notes (one per line)', description: 'Shown as bullet points inside the update prompt.', type: 'textarea', placeholder: 'Faster message delivery\nVoice channel stability fixes', live: true },
      { key: 'forceButtonText', label: 'Update button label', description: 'Primary action button text.', type: 'text', placeholder: 'Update now', live: true },
      { key: 'dismissButtonText', label: 'Dismiss button label', description: 'Secondary button text (optional mode only).', type: 'text', placeholder: 'Later', live: true },
      { key: 'allowSkipVersion', label: 'Allow "Skip this version"', description: 'Lets users hide optional prompts until a newer version ships.', type: 'boolean', live: true },
    ],
  },
  {
    id: 'platform',
    title: 'Platform & Maintenance',
    description: 'Global switches for maintenance mode, signups, and open communities.',
    fields: [
      { key: 'maintenanceMode', label: 'Maintenance mode', description: 'Blocks new chat messages with a 503 maintenance notice.', type: 'boolean', live: true },
      { key: 'maintenanceMessage', label: 'Maintenance message', description: 'Message shown when maintenance mode is active.', type: 'text', live: true },
      { key: 'registrationEnabled', label: 'Allow new registrations', description: 'Exposed in public config for web/mobile signup gates.', type: 'boolean' },
      { key: 'openCommunitiesEnabled', label: 'Open communities', description: 'Controls public read-only spaces in client apps.', type: 'boolean' },
      { key: 'maxBotsPerUser', label: 'Max bots per user', description: 'Maximum developer bots owned per account.', type: 'number', unit: 'bots', min: 0, max: 100 },
    ],
  },
  {
    id: 'groups',
    title: 'Group Chats',
    description: 'Member and naming limits enforced by chat-service.',
    fields: [
      { key: 'maxUsersPerGroup', label: 'Max users per group', description: 'Applies when creating groups or adding new members.', type: 'number', unit: 'users', min: 2, max: 5000, live: true },
      { key: 'maxGroupNameLength', label: 'Max group name length', description: 'Character cap for group chat names.', type: 'number', unit: 'chars', min: 10, max: 200 },
    ],
  },
  {
    id: 'spaces',
    title: 'Spaces',
    description: 'Capacity and asset limits enforced by spaces-service.',
    fields: [
      { key: 'maxUsersPerSpace', label: 'Max users per space', description: 'Rejects new invite joins once memberCount hits this cap.', type: 'number', unit: 'members', min: 2, max: 1000000, live: true },
      { key: 'maxSpacesPerUser', label: 'Max spaces per user', description: 'Maximum spaces a single account can own.', type: 'number', unit: 'spaces', min: 1, max: 500, live: true },
      { key: 'maxChannelsPerSpace', label: 'Max channels per space', description: 'Applies to creating text, voice, announcement, or forum channels.', type: 'number', unit: 'channels', min: 5, max: 500, live: true },
      { key: 'maxRolesPerSpace', label: 'Max roles per space', description: 'Maximum custom roles per space.', type: 'number', unit: 'roles', min: 5, max: 250, live: true },
      { key: 'maxCustomEmojisPerSpace', label: 'Max custom emojis per space', description: 'Maximum uploaded emoji assets per space.', type: 'number', unit: 'emojis', min: 0, max: 500, live: true },
      { key: 'maxAssetUploadMb', label: 'Max icon/banner upload', description: 'Max file size for space icons and banners.', type: 'number', unit: 'MB', min: 1, max: 50, live: true },
    ],
  },
  {
    id: 'voice',
    title: 'Voice & Calls',
    description: 'Participant and stream caps enforced by voice-service.',
    fields: [
      { key: 'voiceEnabled', label: 'Voice & calls enabled', description: 'Disabling blocks joining new voice channels and calls.', type: 'boolean', live: true },
      { key: 'maxUsersPerVc', label: 'Max users in VC', description: 'Participant cap per space voice channel.', type: 'number', unit: 'users', min: 2, max: 500, live: true },
      { key: 'maxUsersPerGroupCall', label: 'Max users in group call', description: 'Participant cap for DM/group calls.', type: 'number', unit: 'users', min: 2, max: 100, live: true },
      { key: 'maxVcVideoStreams', label: 'Max video streams in VC', description: 'Simultaneous camera/screen publishers allowed per VC.', type: 'number', unit: 'streams', min: 1, max: 100, live: true },
      { key: 'maxCallDurationSeconds', label: 'Max call duration', description: 'Hard duration limit for calls.', type: 'number', unit: 'sec', min: 60, max: 86400 },
    ],
  },
  {
    id: 'uploads',
    title: 'Chat Uploads',
    description: 'File size limits enforced on /media/reserve in chat-service.',
    fields: [
      { key: 'uploadsEnabled', label: 'Uploads enabled', description: 'Global kill-switch for chat, reel, story, and post uploads.', type: 'boolean', live: true },
      { key: 'maxFileUploadMb', label: 'Max generic file size', description: 'Limit for non-image/video/audio attachments.', type: 'number', unit: 'MB', min: 1, max: 2048, live: true },
      { key: 'maxImageUploadMb', label: 'Max image upload size', description: 'Limit for image attachments in chat.', type: 'number', unit: 'MB', min: 1, max: 200, live: true },
      { key: 'maxVideoUploadMb', label: 'Max video upload size', description: 'Limit for video attachments in chat.', type: 'number', unit: 'MB', min: 1, max: 2048, live: true },
      { key: 'maxAudioUploadMb', label: 'Max audio / voice note size', description: 'Limit for audio files and voice notes.', type: 'number', unit: 'MB', min: 1, max: 250, live: true },
    ],
  },
  {
    id: 'reels',
    title: 'Reels',
    description: 'Size, duration, and caption rules enforced by core-backend.',
    fields: [
      { key: 'maxVideoMb', label: 'Max reel video size', description: 'Presigned upload and confirm cap for reel videos.', type: 'number', unit: 'MB', min: 1, max: 1024, live: true },
      { key: 'maxThumbnailMb', label: 'Max reel thumbnail size', description: 'Upload cap for reel cover images.', type: 'number', unit: 'MB', min: 1, max: 50, live: true },
      { key: 'minDurationSeconds', label: 'Min reel length', description: 'Shortest allowed reel duration.', type: 'number', unit: 'sec', min: 1, max: 60, live: true },
      { key: 'maxDurationSeconds', label: 'Max reel length', description: 'Longest allowed reel duration.', type: 'number', unit: 'sec', min: 10, max: 600, live: true },
      { key: 'maxCaptionLength', label: 'Max reel caption length', description: 'Character cap for reel captions.', type: 'number', unit: 'chars', min: 50, max: 2200, live: true },
    ],
  },
  {
    id: 'stories',
    title: 'Stories',
    description: 'Media size, duration, and expiration rules enforced by core-backend.',
    fields: [
      { key: 'maxImageMb', label: 'Max story image size', description: 'Upload cap for image stories.', type: 'number', unit: 'MB', min: 1, max: 100, live: true },
      { key: 'maxVideoMb', label: 'Max story video size', description: 'Upload cap for video stories.', type: 'number', unit: 'MB', min: 1, max: 500, live: true },
      { key: 'maxDurationSeconds', label: 'Max story length', description: 'Longest allowed story duration.', type: 'number', unit: 'sec', min: 5, max: 120, live: true },
      { key: 'ttlHours', label: 'Story expiry time', description: 'Hours before newly created stories expire.', type: 'number', unit: 'hrs', min: 1, max: 168, live: true },
    ],
  },
  {
    id: 'posts',
    title: 'Posts',
    description: 'Image and caption limits for feed posts.',
    fields: [
      { key: 'maxImageMb', label: 'Max post image size', description: 'Upload and confirm cap for feed post images.', type: 'number', unit: 'MB', min: 1, max: 100, live: true },
      { key: 'maxCaptionLength', label: 'Max post caption length', description: 'Character cap exposed to web/mobile clients.', type: 'number', unit: 'chars', min: 100, max: 10000 },
    ],
  },
  {
    id: 'chat',
    title: 'Chat & WebSocket',
    description: 'Message payload and real-time connection controls.',
    fields: [
      { key: 'maxMessageLength', label: 'Max message length', description: 'Enforced on POST /conversations/:id/messages.', type: 'number', unit: 'chars', min: 200, max: 20000, live: true },
      { key: 'wsMaxConnectionsPerUser', label: 'Max WS connections / user', description: 'Per-user concurrent WebSocket limit.', type: 'number', unit: 'conns', min: 1, max: 50 },
      { key: 'allowE2eOnlyMode', label: 'Prefer E2E-only mode', description: 'Client hint to enforce encrypted DM rooms.', type: 'boolean' },
    ],
  },
  {
    id: 'rateLimits',
    title: 'Rate Limits',
    description: 'Per-user and endpoint throttle thresholds.',
    fields: [
      { key: 'messagesPerMinute', label: 'Messages per minute', description: 'Dynamic Redis per-user counter enforced on message send.', type: 'number', unit: '/min', min: 1, max: 600, live: true },
      { key: 'groupCreatesPerMinute', label: 'Group creates per minute', description: 'Exposed in runtime config for group creation throttling.', type: 'number', unit: '/min', min: 1, max: 60 },
      { key: 'uploadsPerMinute', label: 'Uploads per minute', description: 'Exposed in runtime config for upload throttling.', type: 'number', unit: '/min', min: 1, max: 300 },
      { key: 'apiRequestsPerMinute', label: 'API requests per minute', description: 'Default client/gateway request budget.', type: 'number', unit: '/min', min: 30, max: 3000 },
      { key: 'loginAttemptsPerMinute', label: 'Login attempts per minute', description: 'Auth brute-force budget setting.', type: 'number', unit: '/min', min: 3, max: 120 },
    ],
  },
];

export function ConfigPanel({ notify }: { notify: (text: string, tone?: 'ok' | 'err') => void }) {
  const [saved, setSaved] = useState<PlatformConfig | null>(null);
  const [draft, setDraft] = useState<PlatformConfig | null>(null);
  const [defaults, setDefaults] = useState<PlatformConfig | null>(null);
  const [meta, setMeta] = useState<{ updatedAt: string | null; updatedBy: string | null }>({
    updatedAt: null,
    updatedBy: null,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<SectionKey | 'all'>('all');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getConfig();
      setSaved(res.config);
      setDraft(res.config);
      setDefaults(res.defaults);
      setMeta({ updatedAt: res.updatedAt, updatedBy: res.updatedBy });
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Failed to load config', 'err');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const diffPatch = useMemo(() => {
    if (!saved || !draft) return { patch: {} as Record<string, Record<string, unknown>>, count: 0 };
    const patch: Record<string, Record<string, unknown>> = {};
    let count = 0;
    for (const sec of SECTIONS) {
      const sObj = saved[sec.id] as Record<string, unknown>;
      const dObj = draft[sec.id] as Record<string, unknown>;
      for (const f of sec.fields) {
        if (sObj[f.key] !== dObj[f.key]) {
          if (!patch[sec.id]) patch[sec.id] = {};
          patch[sec.id][f.key] = dObj[f.key];
          count++;
        }
      }
    }
    return { patch, count };
  }, [saved, draft]);

  const updateField = (section: SectionKey, key: string, value: number | boolean | string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [section]: {
          ...prev[section],
          [key]: value,
        },
      };
    });
  };

  const handleSave = async () => {
    if (diffPatch.count === 0) return;
    setSaving(true);
    try {
      const res = await adminApi.updateConfig(diffPatch.patch as any);
      setSaved(res.config);
      setDraft(res.config);
      setDefaults(res.defaults);
      setMeta({ updatedAt: res.updatedAt, updatedBy: res.updatedBy });
      notify(`Saved ${res.changedCount ?? diffPatch.count} setting(s) — live across services`);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Save failed', 'err');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async (section?: SectionKey) => {
    setResetting(section || 'all');
    try {
      const res = await adminApi.resetConfig(section);
      setSaved(res.config);
      setDraft(res.config);
      setDefaults(res.defaults);
      setMeta({ updatedAt: res.updatedAt, updatedBy: res.updatedBy });
      notify(section ? `Reset ${section} to defaults` : 'Reset all config to defaults');
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Reset failed', 'err');
    } finally {
      setResetting(null);
    }
  };

  const handleExport = () => {
    if (!draft) return;
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nebron-platform-config.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await adminApi.updateConfig(parsed);
      setSaved(res.config);
      setDraft(res.config);
      setDefaults(res.defaults);
      setMeta({ updatedAt: res.updatedAt, updatedBy: res.updatedBy });
      notify('Imported and applied platform config');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid JSON config file', 'err');
    }
  };

  if (loading || !draft || !saved || !defaults) {
    return (
      <div className="flex items-center justify-center py-20 text-zinc-500 text-sm gap-2">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading runtime config…
      </div>
    );
  }

  const visibleSections =
    activeSection === 'all' ? SECTIONS : SECTIONS.filter((s) => s.id === activeSection);

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-semibold text-white">Runtime Platform Config</h3>
            {diffPatch.count > 0 && (
              <span className="rounded-full bg-amber-500/15 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                {diffPatch.count} unsaved change{diffPatch.count === 1 ? '' : 's'}
              </span>
            )}
          </div>
          <p className="text-[11px] text-zinc-500">
            Stored in MongoDB + mirrored to Redis (propagates within ~10s, no container restart).
            {meta.updatedBy && meta.updatedAt && (
              <>
                {' '}Last saved by <span className="text-zinc-300">@{meta.updatedBy}</span> on{' '}
                {new Date(meta.updatedAt).toLocaleString()}.
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <input ref={fileInputRef} type="file" accept="application/json" onChange={handleImport} className="hidden" />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
          >
            <Upload className="h-3.5 w-3.5" /> Import
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" /> Export
          </button>
          {diffPatch.count > 0 && (
            <button
              type="button"
              onClick={() => setDraft(saved)}
              className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
            >
              Discard
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset ALL platform settings to defaults?')) void handleReset();
            }}
            disabled={resetting !== null}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-rose-300 hover:bg-zinc-800 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset All
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || diffPatch.count === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:hover:bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            Save Changes
          </button>
        </div>
      </div>

      {/* Section Filter Bar */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setActiveSection('all')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
            activeSection === 'all'
              ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
              : 'bg-[#0c0c10] text-zinc-400 border-zinc-800 hover:text-white'
          }`}
        >
          All ({SECTIONS.length})
        </button>
        {SECTIONS.map((s) => {
          const secDirty = Object.keys(diffPatch.patch[s.id] || {}).length;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveSection(s.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors inline-flex items-center gap-1.5 ${
                activeSection === s.id
                  ? 'bg-zinc-100 text-zinc-950 border-zinc-100'
                  : 'bg-[#0c0c10] text-zinc-400 border-zinc-800 hover:text-white'
              }`}
            >
              {s.title}
              {secDirty > 0 && <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />}
            </button>
          );
        })}
      </div>

      {/* Live Effective Desktop Policy Matrix */}
      {(activeSection === 'all' ||
        activeSection === 'desktopUpdate' ||
        activeSection === 'desktopWindows' ||
        activeSection === 'desktopLinux' ||
        activeSection === 'desktopMacos') && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(
            [
              { key: 'desktopWindows' as const, label: 'Windows', ext: '.exe / .msi' },
              { key: 'desktopLinux' as const, label: 'Linux', ext: '.deb / .AppImage / .rpm' },
              { key: 'desktopMacos' as const, label: 'macOS', ext: '.dmg' },
            ]
          ).map(({ key, label, ext }) => {
            const g = draft.desktopUpdate;
            const o = draft[key];
            const active = g.enabled && o.enabled;
            const effMode = !active ? 'off' : o.overrideGlobal ? o.mode : g.mode;
            const effLatest = o.overrideGlobal ? o.latestVersion : g.latestVersion;
            const effMin = o.overrideGlobal ? o.minSupportedVersion : g.minSupportedVersion;
            const badgeCls =
              effMode === 'force'
                ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                : effMode === 'optional'
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                : 'bg-zinc-800 text-zinc-400 border-zinc-700';

            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveSection(key)}
                className="text-left rounded-xl border border-zinc-800/80 bg-[#0c0c10] hover:border-zinc-700 p-3.5 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">{label}</span>
                  <span className={`rounded-full border px-2 py-0.5 text-[10px] font-mono uppercase ${badgeCls}`}>
                    {effMode}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px] font-mono text-zinc-400">
                  <span>latest v{effLatest} · min v{effMin}</span>
                  <span className="text-[10px] text-zinc-500">
                    {o.overrideGlobal ? 'custom' : 'global'}
                  </span>
                </div>
                <p className="mt-1 text-[10px] text-zinc-500 truncate">{ext}</p>
              </button>
            );
          })}
        </div>
      )}

      {/* Section Cards */}
      <div className="grid grid-cols-1 gap-4">
        {visibleSections.map((sec) => {
          const secSaved = saved[sec.id] as Record<string, any>;
          const secDraft = draft[sec.id] as Record<string, any>;
          const secDefault = defaults[sec.id] as Record<string, any>;

          return (
            <section
              key={sec.id}
              className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-zinc-800/70 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-white">{sec.title}</h4>
                  <p className="text-[11px] text-zinc-500">{sec.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleReset(sec.id)}
                  disabled={resetting !== null}
                  className="text-[11px] text-zinc-400 hover:text-white inline-flex items-center gap-1 shrink-0"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>

              <div className="divide-y divide-zinc-800/60">
                {sec.fields.map((f) => {
                  const val = secDraft[f.key];
                  const isDirty = val !== secSaved[f.key];
                  const isModifiedFromDefault = val !== secDefault[f.key];

                  return (
                    <div
                      key={`${sec.id}.${f.key}`}
                      className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isDirty ? 'bg-amber-500/[0.04]' : ''
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-medium text-zinc-100">{f.label}</span>
                          {f.live && (
                            <span className="rounded bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 text-[9px] font-mono uppercase text-emerald-400">
                              enforced
                            </span>
                          )}
                          {isDirty && (
                            <span className="rounded bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 text-[9px] font-mono uppercase text-amber-300">
                              unsaved
                            </span>
                          )}
                          {!isDirty && isModifiedFromDefault && (
                            <span className="text-[10px] font-mono text-zinc-500">
                              default: {String(secDefault[f.key])}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-0.5">{f.description}</p>
                      </div>

                      <div className="shrink-0">
                        {f.type === 'boolean' ? (
                          <button
                            type="button"
                            role="switch"
                            aria-checked={Boolean(val)}
                            onClick={() => updateField(sec.id, f.key, !val)}
                            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                              val ? 'bg-emerald-500' : 'bg-zinc-700'
                            }`}
                          >
                            <span
                              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                                val ? 'translate-x-6' : 'translate-x-1'
                              }`}
                            />
                          </button>
                        ) : f.type === 'select' ? (
                          <select
                            value={String(val ?? '')}
                            onChange={(e) => updateField(sec.id, f.key, e.target.value)}
                            className={`w-full sm:w-52 rounded-lg border bg-zinc-950 px-3 py-1.5 text-xs text-white focus:outline-none ${
                              isDirty
                                ? 'border-amber-500/60 focus:border-amber-400'
                                : 'border-zinc-800 focus:border-indigo-500'
                            }`}
                          >
                            {(f.options || []).map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : f.type === 'textarea' ? (
                          <textarea
                            rows={3}
                            value={String(val ?? '')}
                            onChange={(e) => updateField(sec.id, f.key, e.target.value)}
                            placeholder={f.placeholder || ''}
                            className={`w-full sm:w-80 rounded-lg border bg-zinc-950 px-3 py-1.5 text-xs text-white focus:outline-none resize-y ${
                              isDirty
                                ? 'border-amber-500/60 focus:border-amber-400'
                                : 'border-zinc-800 focus:border-indigo-500'
                            }`}
                          />
                        ) : f.type === 'text' ? (
                          <input
                            type="text"
                            value={String(val ?? '')}
                            onChange={(e) => updateField(sec.id, f.key, e.target.value)}
                            placeholder={f.placeholder || 'Optional message…'}
                            className={`w-full sm:w-80 rounded-lg border bg-zinc-950 px-3 py-1.5 text-xs text-white focus:outline-none ${
                              isDirty
                                ? 'border-amber-500/60 focus:border-amber-400'
                                : 'border-zinc-800 focus:border-indigo-500'
                            }`}
                          />
                        ) : (
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={f.min}
                              max={f.max}
                              value={Number(val)}
                              onChange={(e) => {
                                const parsed = parseInt(e.target.value, 10);
                                if (!Number.isNaN(parsed)) {
                                  updateField(sec.id, f.key, parsed);
                                }
                              }}
                              className={`w-28 rounded-lg border bg-zinc-950 px-3 py-1.5 text-xs font-mono text-right text-white tabular-nums focus:outline-none ${
                                isDirty
                                  ? 'border-amber-500/60 focus:border-amber-400'
                                  : 'border-zinc-800 focus:border-indigo-500'
                              }`}
                            />
                            {f.unit && (
                              <span className="text-[11px] font-mono text-zinc-500 w-12">
                                {f.unit}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
