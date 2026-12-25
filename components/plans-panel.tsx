'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Gem,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  adminApi,
  type ManagedUser,
  type PlanId,
  type PlanLimits,
  type PlansResponse,
  type PremiumPlan,
} from '@/lib/admin-api';

const LIMIT_NUM_FIELDS: Array<{ key: keyof PlanLimits; label: string; unit: string; min: number; max: number }> = [
  { key: 'maxFileUploadMb', label: 'Max file upload', unit: 'MB', min: 1, max: 2048 },
  { key: 'maxImageUploadMb', label: 'Max image upload', unit: 'MB', min: 1, max: 200 },
  { key: 'maxVideoUploadMb', label: 'Max video upload', unit: 'MB', min: 1, max: 2048 },
  { key: 'maxAudioUploadMb', label: 'Max audio / voice note', unit: 'MB', min: 1, max: 250 },
  { key: 'maxReelVideoMb', label: 'Max reel video size', unit: 'MB', min: 1, max: 1024 },
  { key: 'maxReelDurationSeconds', label: 'Max reel length', unit: 'sec', min: 10, max: 600 },
  { key: 'maxStoryDurationSeconds', label: 'Max story length', unit: 'sec', min: 5, max: 120 },
  { key: 'maxMessageLength', label: 'Max message length', unit: 'chars', min: 200, max: 20000 },
  { key: 'maxSpacesJoined', label: 'Max spaces joined', unit: 'spaces', min: 1, max: 500 },
  { key: 'maxSpacesOwned', label: 'Max spaces owned', unit: 'spaces', min: 1, max: 200 },
  { key: 'maxUsersPerGroup', label: 'Max users per group', unit: 'users', min: 2, max: 5000 },
  { key: 'messagesPerMinute', label: 'Messages / min rate limit', unit: '/min', min: 1, max: 600 },
  { key: 'includedBoosts', label: 'Included Space Boosts', unit: 'boosts', min: 0, max: 50 },
  { key: 'boostDiscountPct', label: 'Extra boost discount', unit: '%', min: 0, max: 100 },
  { key: 'zenuxsDriveBoostGb', label: 'Zenuxs Drive storage boost', unit: 'GB', min: 0, max: 10240 },
];

const LIMIT_BOOL_FIELDS: Array<{ key: keyof PlanLimits; label: string; desc: string }> = [
  { key: 'badgeEnabled', label: 'Profile crystal badge', desc: 'Shows the tier badge next to username.' },
  { key: 'customEmojisEverywhere', label: 'Custom emojis anywhere', desc: 'Use emojis across any space & DM.' },
  { key: 'animatedAvatar', label: 'Animated avatar', desc: 'Allow GIF/animated profile pictures.' },
  { key: 'profileBanner', label: 'Profile banner', desc: 'Custom header banner on profile.' },
  { key: 'customProfileTheme', label: 'Custom profile theme', desc: 'Custom accent colors on profile.' },
  { key: 'customSoundboard', label: 'Custom soundboard', desc: 'Use custom sounds in any VC.' },
  { key: 'hdAudio', label: 'HD voice audio', desc: 'Higher bitrate voice & calls.' },
];

function PlanPreviewCard({ plan, billing }: { plan: PremiumPlan; billing: 'monthly' | 'yearly' }) {
  const priceInr = billing === 'yearly' ? plan.yearlyPriceInr : plan.monthlyPriceInr;
  const priceUsd = billing === 'yearly' ? plan.yearlyPriceUsd : plan.monthlyPriceUsd;

  return (
    <div
      className="rounded-2xl border bg-[#0c0c10] p-5 space-y-4 transition-all"
      style={{
        borderColor: plan.highlighted ? `${plan.badgeColor}80` : '#27272a',
        boxShadow: plan.highlighted ? `0 0 0 1px ${plan.badgeColor}30` : undefined,
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <div
            className="h-9 w-9 rounded-xl flex items-center justify-center border"
            style={{
              backgroundColor: `${plan.badgeColor}1a`,
              borderColor: `${plan.badgeColor}40`,
              color: plan.badgeColor,
            }}
          >
            <Gem className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-base font-bold text-white">{plan.name}</h4>
              {plan.badgeLabel && (
                <span
                  className="rounded px-1.5 py-0.5 text-[9px] font-bold tracking-wider uppercase"
                  style={{
                    backgroundColor: `${plan.badgeColor}22`,
                    color: plan.badgeColor,
                  }}
                >
                  {plan.badgeLabel}
                </span>
              )}
            </div>
            <p className="text-[11px] text-zinc-400">{plan.tagline}</p>
          </div>
        </div>
        {plan.highlighted && (
          <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-semibold text-zinc-950 shrink-0">
            Popular
          </span>
        )}
      </div>

      <div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-3xl font-bold text-white font-mono">
            {priceInr === 0 ? 'Free' : `₹${priceInr}`}
          </span>
          {priceInr > 0 && (
            <span className="text-xs text-zinc-500">
              /{billing === 'yearly' ? 'yr' : 'mo'} · ${priceUsd}
            </span>
          )}
        </div>
        {plan.trialDays > 0 && priceInr > 0 && (
          <p className="text-[11px] text-emerald-400 mt-0.5">Includes {plan.trialDays}-day free trial</p>
        )}
      </div>

      <ul className="space-y-2 text-xs text-zinc-300">
        {plan.features.filter(Boolean).map((feat, i) => (
          <li key={i} className="flex items-start gap-2">
            <Check className="h-3.5 w-3.5 shrink-0 mt-0.5" style={{ color: plan.badgeColor }} />
            <span>{feat}</span>
          </li>
        ))}
      </ul>

      <div className="pt-2 border-t border-zinc-800/70 grid grid-cols-4 gap-2 text-[10px] font-mono text-zinc-400">
        <div>
          <span className="text-zinc-500 block">Upload</span>
          <span className="text-zinc-200">{plan.limits.maxFileUploadMb}MB</span>
        </div>
        <div>
          <span className="text-zinc-500 block">Drive</span>
          <span className="text-zinc-200">+{plan.limits.zenuxsDriveBoostGb ?? 0}GB</span>
        </div>
        <div>
          <span className="text-zinc-500 block">Stream</span>
          <span className="text-zinc-200 uppercase">
            {plan.limits.maxStreamQuality} {plan.limits.maxStreamFps}fps
          </span>
        </div>
        <div>
          <span className="text-zinc-500 block">Boosts</span>
          <span className="text-zinc-200">{plan.limits.includedBoosts}</span>
        </div>
      </div>

      {!plan.enabled && (
        <p className="text-[11px] text-rose-400 font-medium">Hidden from public pricing page</p>
      )}
    </div>
  );
}

export function PlansPanel({ notify }: { notify: (text: string, tone?: 'ok' | 'err') => void }) {
  const [data, setData] = useState<PlansResponse | null>(null);
  const [selectedId, setSelectedId] = useState<PlanId>('crystel');
  const [draft, setDraft] = useState<PremiumPlan | null>(null);
  const [view, setView] = useState<'editor' | 'subscribers'>('editor');
  const [previewBilling, setPreviewBilling] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newFeature, setNewFeature] = useState('');

  // Grant subscription state
  const [userQuery, setUserQuery] = useState('');
  const [userResults, setUserResults] = useState<ManagedUser[]>([]);
  const [grantPlanId, setGrantPlanId] = useState<'crystel_lite' | 'crystel'>('crystel');
  const [grantCycle, setGrantCycle] = useState<'monthly' | 'yearly' | 'lifetime' | 'custom'>('monthly');
  const [grantDays, setGrantDays] = useState(30);
  const [grantNote, setGrantNote] = useState('');
  const [grantingUserId, setGrantingUserId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getPlans();
      setData(res);
      const current = res.plans.find((p) => p.id === selectedId) || res.plans[0];
      setDraft(current ? JSON.parse(JSON.stringify(current)) : null);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Failed to load plans', 'err');
    } finally {
      setLoading(false);
    }
  }, [notify, selectedId]);

  useEffect(() => {
    void load();
  }, []);

  const selectPlan = (id: PlanId) => {
    setSelectedId(id);
    const p = data?.plans.find((item) => item.id === id);
    if (p) setDraft(JSON.parse(JSON.stringify(p)));
  };

  const updateDraft = <K extends keyof PremiumPlan>(key: K, value: PremiumPlan[K]) => {
    setDraft((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const updateLimit = <K extends keyof PlanLimits>(key: K, value: PlanLimits[K]) => {
    setDraft((prev) => (prev ? { ...prev, limits: { ...prev.limits, [key]: value } } : prev));
  };

  const handleSave = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      const { id, ...payload } = draft;
      const res = await adminApi.updatePlan(id, payload);
      setData((prev) => (prev ? { ...prev, plans: res.plans, updatedAt: res.updatedAt } : prev));
      setDraft(JSON.parse(JSON.stringify(res.plan)));
      notify(`Saved ${res.plan.name}`);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Save failed', 'err');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!draft) return;
    if (!window.confirm(`Reset "${draft.name}" to default settings?`)) return;
    setSaving(true);
    try {
      const res = await adminApi.resetPlan(draft.id);
      setData((prev) => (prev ? { ...prev, plans: res.plans, updatedAt: res.updatedAt } : prev));
      setDraft(JSON.parse(JSON.stringify(res.plan)));
      notify(`Reset ${res.plan.name} to defaults`);
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Reset failed', 'err');
    } finally {
      setSaving(false);
    }
  };

  const searchUsers = async () => {
    if (!userQuery.trim()) return;
    try {
      const res = await adminApi.getUsers({ q: userQuery.trim(), filter: 'all', page: 1 });
      setUserResults(res.users.slice(0, 6));
    } catch {
      notify('User search failed', 'err');
    }
  };

  const handleGrant = async (userId: string) => {
    setGrantingUserId(userId);
    try {
      await adminApi.grantSubscription({
        userId,
        planId: grantPlanId,
        billingCycle: grantCycle,
        durationDays: grantCycle === 'custom' ? grantDays : undefined,
        note: grantNote.trim() || undefined,
      });
      notify(`Granted ${grantPlanId === 'crystel' ? 'Crystel' : 'Crystel Lite'}`);
      setUserResults([]);
      setUserQuery('');
      setGrantNote('');
      await load();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Grant failed', 'err');
    } finally {
      setGrantingUserId(null);
    }
  };

  const handleRevoke = async (userId: string) => {
    try {
      await adminApi.revokeSubscription(userId);
      notify('Subscription revoked');
      await load();
    } catch (e) {
      notify(e instanceof Error ? e.message : 'Revoke failed', 'err');
    }
  };

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center py-20 text-zinc-500 text-sm gap-2">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading Crystel plans…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* KPIs */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
            <p className="text-[11px] text-zinc-500">Crystel Subscribers</p>
            <p className="text-2xl font-bold text-purple-400 mt-1">{data.stats.crystelCount}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
            <p className="text-[11px] text-zinc-500">Crystel Lite Subscribers</p>
            <p className="text-2xl font-bold text-sky-400 mt-1">{data.stats.crystelLiteCount}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
            <p className="text-[11px] text-zinc-500">Est. MRR (INR)</p>
            <p className="text-2xl font-bold text-emerald-400 mt-1 font-mono">₹{data.stats.mrrInr}</p>
          </div>
          <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-4">
            <p className="text-[11px] text-zinc-500">Est. MRR (USD)</p>
            <p className="text-2xl font-bold text-white mt-1 font-mono">${data.stats.mrrUsd}</p>
          </div>
        </div>
      )}

      {/* Sub-view Switcher */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="inline-flex rounded-xl border border-zinc-800 bg-[#0c0c10] p-1 gap-1">
          <button
            type="button"
            onClick={() => setView('editor')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
              view === 'editor' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" /> Customize Plans
          </button>
          <button
            type="button"
            onClick={() => setView('subscribers')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
              view === 'subscribers' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Subscribers &amp; Grant ({data?.stats.totalPaid ?? 0})
          </button>
        </div>

        {view === 'editor' && (
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-zinc-800 bg-[#0c0c10] p-0.5 text-[11px]">
              {(['monthly', 'yearly'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setPreviewBilling(b)}
                  className={`px-2.5 py-1 rounded capitalize ${
                    previewBilling === b ? 'bg-zinc-800 text-white font-semibold' : 'text-zinc-500'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save Plan
            </button>
          </div>
        )}
      </div>

      {/* PLAN EDITOR VIEW */}
      {view === 'editor' && draft && data && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">
          <div className="xl:col-span-2 space-y-4">
            {/* Plan Selector Pills */}
            <div className="flex flex-wrap gap-2">
              {data.plans.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPlan(p.id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    selectedId === p.id
                      ? 'bg-zinc-900 text-white border-zinc-600'
                      : 'bg-[#0c0c10] text-zinc-400 border-zinc-800 hover:text-white'
                  }`}
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.badgeColor }} />
                  {p.name}
                </button>
              ))}
            </div>

            {/* Identity & Pricing */}
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-4">
              <h4 className="text-sm font-semibold text-white">Identity &amp; Pricing</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-zinc-400">Display Name</span>
                  <input
                    type="text"
                    value={draft.name}
                    onChange={(e) => updateDraft('name', e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400">Badge Label</span>
                  <input
                    type="text"
                    value={draft.badgeLabel}
                    onChange={(e) => updateDraft('badgeLabel', e.target.value)}
                    placeholder="LITE / CRYSTEL"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-zinc-400">Tagline</span>
                  <input
                    type="text"
                    value={draft.tagline}
                    onChange={(e) => updateDraft('tagline', e.target.value)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400">Accent / Badge Color</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={draft.badgeColor}
                      onChange={(e) => updateDraft('badgeColor', e.target.value)}
                      className="h-9 w-12 rounded border border-zinc-800 bg-zinc-950 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={draft.badgeColor}
                      onChange={(e) => updateDraft('badgeColor', e.target.value)}
                      className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-white"
                    />
                  </div>
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400">Free Trial Days</span>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={draft.trialDays}
                    onChange={(e) => updateDraft('trialDays', parseInt(e.target.value, 10) || 0)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400">Monthly Price (INR ₹)</span>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={draft.monthlyPriceInr}
                    onChange={(e) => updateDraft('monthlyPriceInr', Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400">Yearly Price (INR ₹)</span>
                  <input
                    type="number"
                    min={0}
                    step="1"
                    value={draft.yearlyPriceInr}
                    onChange={(e) => updateDraft('yearlyPriceInr', Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400">Monthly Price (USD $)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={draft.monthlyPriceUsd}
                    onChange={(e) => updateDraft('monthlyPriceUsd', Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-white"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400">Yearly Price (USD $)</span>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={draft.yearlyPriceUsd}
                    onChange={(e) => updateDraft('yearlyPriceUsd', Number(e.target.value) || 0)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-white"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-6 pt-2 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer text-zinc-200">
                  <input
                    type="checkbox"
                    checked={draft.enabled}
                    onChange={(e) => updateDraft('enabled', e.target.checked)}
                    className="accent-emerald-500"
                  />
                  Visible &amp; active on public plans
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer text-zinc-200">
                  <input
                    type="checkbox"
                    checked={draft.highlighted}
                    onChange={(e) => updateDraft('highlighted', e.target.checked)}
                    className="accent-indigo-500"
                  />
                  Highlight as Popular
                </label>
              </div>
            </div>

            {/* Numeric Limits & Voice */}
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-4">
              <h4 className="text-sm font-semibold text-white">Plan Limits &amp; Streaming</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                {LIMIT_NUM_FIELDS.map((f) => (
                  <label key={f.key} className="space-y-1">
                    <span className="text-zinc-400 flex justify-between">
                      <span>{f.label}</span>
                      <span className="text-zinc-600 font-mono">{f.unit}</span>
                    </span>
                    <input
                      type="number"
                      min={f.min}
                      max={f.max}
                      value={Number(draft.limits[f.key])}
                      onChange={(e) => updateLimit(f.key, (parseInt(e.target.value, 10) || 0) as any)}
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 font-mono text-white"
                    />
                  </label>
                ))}
                <label className="space-y-1">
                  <span className="text-zinc-400">Max Stream Quality</span>
                  <select
                    value={draft.limits.maxStreamQuality}
                    onChange={(e) => updateLimit('maxStreamQuality', e.target.value as any)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
                  >
                    <option value="720p">720p HD</option>
                    <option value="1080p">1080p Full HD</option>
                    <option value="1440p">1440p 2K</option>
                    <option value="4k">4K Ultra HD</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-zinc-400">Max Stream FPS</span>
                  <select
                    value={draft.limits.maxStreamFps}
                    onChange={(e) => updateLimit('maxStreamFps', (Number(e.target.value) === 60 ? 60 : 30) as 30 | 60)}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
                  >
                    <option value={30}>30 FPS</option>
                    <option value={60}>60 FPS</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Perk Toggles */}
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
              <h4 className="text-sm font-semibold text-white">Perks &amp; Cosmetic Unlocks</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {LIMIT_BOOL_FIELDS.map((f) => {
                  const on = Boolean(draft.limits[f.key]);
                  return (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => updateLimit(f.key, !on as any)}
                      className={`text-left rounded-xl border p-3 flex items-center justify-between gap-3 transition-colors ${
                        on
                          ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                          : 'border-zinc-800 bg-zinc-950/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-white">{f.label}</p>
                        <p className="text-[11px] text-zinc-500">{f.desc}</p>
                      </div>
                      <span
                        className={`h-5 w-9 rounded-full shrink-0 relative transition-colors ${
                          on ? 'bg-emerald-500' : 'bg-zinc-700'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform ${
                            on ? 'translate-x-4' : 'translate-x-0.5'
                          }`}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bullet Features Editor */}
            <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-3">
              <h4 className="text-sm font-semibold text-white">Displayed Feature List</h4>
              <div className="space-y-2">
                {draft.features.map((feat, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={feat}
                      onChange={(e) => {
                        const next = [...draft.features];
                        next[idx] = e.target.value;
                        updateDraft('features', next);
                      }}
                      className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => updateDraft('features', draft.features.filter((_, i) => i !== idx))}
                      className="rounded-lg border border-zinc-800 p-1.5 text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={newFeature}
                  onChange={(e) => setNewFeature(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newFeature.trim()) {
                      updateDraft('features', [...draft.features, newFeature.trim()]);
                      setNewFeature('');
                    }
                  }}
                  placeholder="Add a perk bullet…"
                  className="flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newFeature.trim()) return;
                    updateDraft('features', [...draft.features, newFeature.trim()]);
                    setNewFeature('');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 text-xs text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Add
                </button>
              </div>
            </div>
          </div>

          {/* Live Preview Sidebar */}
          <div className="space-y-3 xl:sticky xl:top-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500 px-1">
              Live Card Preview ({previewBilling})
            </p>
            <PlanPreviewCard plan={draft} billing={previewBilling} />
            <p className="text-[11px] text-zinc-500 px-1">
              Served publicly at <span className="font-mono text-zinc-300">/public/plans</span> and cached in Redis (<span className="font-mono text-zinc-300">platform:plans</span>).
            </p>
          </div>
        </div>
      )}

      {/* SUBSCRIBERS & GRANT VIEW */}
      {view === 'subscribers' && data && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] p-5 space-y-4">
            <div className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-purple-400" />
              <h4 className="text-sm font-semibold text-white">Grant Crystel Plan to User</h4>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <select
                value={grantPlanId}
                onChange={(e) => setGrantPlanId(e.target.value as 'crystel_lite' | 'crystel')}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
              >
                <option value="crystel">Crystel</option>
                <option value="crystel_lite">Crystel Lite</option>
              </select>
              <select
                value={grantCycle}
                onChange={(e) => setGrantCycle(e.target.value as any)}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
              >
                <option value="monthly">Monthly (30d)</option>
                <option value="yearly">Yearly (365d)</option>
                <option value="lifetime">Lifetime</option>
                <option value="custom">Custom days</option>
              </select>
              {grantCycle === 'custom' && (
                <input
                  type="number"
                  min={1}
                  max={3650}
                  value={grantDays}
                  onChange={(e) => setGrantDays(parseInt(e.target.value, 10) || 30)}
                  placeholder="Days"
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-white font-mono"
                />
              )}
              <input
                type="text"
                value={grantNote}
                onChange={(e) => setGrantNote(e.target.value)}
                placeholder="Optional note / reason"
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-white"
              />
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && void searchUsers()}
                  placeholder="Search username or name…"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-9 pr-3 py-2 text-xs text-white"
                />
              </div>
              <button
                type="button"
                onClick={searchUsers}
                className="rounded-lg bg-zinc-800 hover:bg-zinc-700 px-4 py-2 text-xs font-semibold text-white"
              >
                Find
              </button>
            </div>

            {userResults.length > 0 && (
              <div className="divide-y divide-zinc-800/70 rounded-xl border border-zinc-800 overflow-hidden">
                {userResults.map((u) => (
                  <div key={u.userId} className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-zinc-950/60">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">
                        {u.name || u.username} <span className="text-zinc-500 font-normal">@{u.username}</span>
                      </p>
                      <p className="text-[10px] font-mono text-zinc-500 truncate">{u.userId}</p>
                    </div>
                    <button
                      type="button"
                      disabled={grantingUserId === u.userId}
                      onClick={() => void handleGrant(u.userId)}
                      className="rounded-lg bg-purple-600 hover:bg-purple-500 px-3 py-1.5 text-[11px] font-semibold text-white shrink-0"
                    >
                      {grantingUserId === u.userId ? 'Granting…' : `Grant ${grantPlanId === 'crystel' ? 'Crystel' : 'Crystel Lite'}`}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-zinc-800/80 bg-[#0c0c10] overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-zinc-500 border-b border-zinc-800">
                  <th className="p-3">User</th>
                  <th className="p-3">Plan</th>
                  <th className="p-3">Cycle</th>
                  <th className="p-3">Expires</th>
                  <th className="p-3">Granted By</th>
                  <th className="p-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {data.subscribers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-zinc-500">
                      No active Crystel subscribers yet. Use the search box above to grant one.
                    </td>
                  </tr>
                ) : (
                  data.subscribers.map((s) => (
                    <tr key={s.userId} className="hover:bg-zinc-900/40">
                      <td className="p-3">
                        <p className="text-white font-medium">@{s.username}</p>
                        {s.note && <p className="text-[10px] text-zinc-500">{s.note}</p>}
                      </td>
                      <td className="p-3">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            s.planId === 'crystel'
                              ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                              : 'bg-sky-500/15 text-sky-300 border border-sky-500/30'
                          }`}
                        >
                          {s.planId === 'crystel' ? 'Crystel' : 'Crystel Lite'}
                        </span>
                      </td>
                      <td className="p-3 capitalize text-zinc-300">{s.billingCycle}</td>
                      <td className="p-3 text-zinc-400 font-mono text-[11px]">
                        {s.expiresAt ? new Date(s.expiresAt).toLocaleDateString() : 'Lifetime'}
                      </td>
                      <td className="p-3 text-zinc-500">{s.grantedBy ? `@${s.grantedBy}` : '—'}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => void handleRevoke(s.userId)}
                          className="rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1 text-[11px] text-rose-300"
                        >
                          Revoke
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
