export const ADMIN_API_URL = (
  process.env.NEXT_PUBLIC_ADMIN_API_URL || 'https://admin-api.nebron.live'
).replace(/\/+$/, '');

export const WEB_URL = (
  process.env.NEXT_PUBLIC_WEB_URL || 'https://app.nebron.live'
).replace(/\/+$/, '');

const TOKEN_STORAGE_KEY = 'nebron_admin_token';

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  if (typeof window === 'undefined') return;
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore
  }
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    ...(init.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${ADMIN_API_URL}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    const data = await res.json().catch(() => null);
    throw new Error(data?.error?.message || data?.message || `HTTP ${res.status}`);
  }

  return res.json() as Promise<T>;
}

export interface AdminUser {
  userId: string;
  username: string;
  name: string | null;
  email: string | null;
  avatarUrl: string | null;
}

export interface OverviewResponse {
  kpis: {
    totalUsers: number;
    verifiedUsers: number;
    bannedUsers: number;
    privateUsers: number;
    adminUsers: number;
    totalSpaces: number;
    verifiedSpaces: number;
    openSpaces: number;
    totalChannels: number;
    totalPosts: number;
    totalReels: number;
    totalStories: number;
    totalBots: number;
    messagesToday: number;
    activeVoiceUsers: number;
    activeVoiceRooms: number;
  };
  visibilityDistribution: Array<{ name: string; value: number; color: string }>;
  growthSeries: Array<{ date: string; label: string; users: number; spaces: number; posts: number; reels: number }>;
  topSpaces: Array<{
    id: string;
    name: string;
    iconUrl: string | null;
    memberCount: number;
    visibility: string;
    verified: boolean;
    category: string | null;
  }>;
}

export interface PlatformConfig {
  groups: { maxUsersPerGroup: number; maxGroupNameLength: number };
  spaces: {
    maxUsersPerSpace: number;
    maxSpacesPerUser: number;
    maxChannelsPerSpace: number;
    maxRolesPerSpace: number;
    maxCustomEmojisPerSpace: number;
    maxAssetUploadMb: number;
  };
  voice: {
    maxUsersPerVc: number;
    maxUsersPerGroupCall: number;
    maxVcVideoStreams: number;
    maxCallDurationSeconds: number;
    voiceEnabled: boolean;
  };
  uploads: {
    maxFileUploadMb: number;
    maxImageUploadMb: number;
    maxVideoUploadMb: number;
    maxAudioUploadMb: number;
    uploadsEnabled: boolean;
  };
  reels: {
    maxVideoMb: number;
    maxThumbnailMb: number;
    minDurationSeconds: number;
    maxDurationSeconds: number;
    maxCaptionLength: number;
  };
  stories: {
    maxImageMb: number;
    maxVideoMb: number;
    maxDurationSeconds: number;
    ttlHours: number;
  };
  posts: {
    maxImageMb: number;
    maxCaptionLength: number;
  };
  chat: {
    maxMessageLength: number;
    wsMaxConnectionsPerUser: number;
    allowE2eOnlyMode: boolean;
  };
  rateLimits: {
    messagesPerMinute: number;
    groupCreatesPerMinute: number;
    uploadsPerMinute: number;
    apiRequestsPerMinute: number;
    loginAttemptsPerMinute: number;
  };
  platform: {
    maintenanceMode: boolean;
    maintenanceMessage: string;
    registrationEnabled: boolean;
    openCommunitiesEnabled: boolean;
    maxBotsPerUser: number;
  };
  mobileUpdate: {
    enabled: boolean;
    mode: 'none' | 'optional' | 'force';
    latestVersion: string;
    minSupportedVersion: string;
    androidDownloadUrl: string;
    iosDownloadUrl: string;
    title: string;
    message: string;
    releaseNotes: string;
    forceButtonText: string;
    dismissButtonText: string;
    allowSkipVersion: boolean;
  };
  desktopUpdate: {
    enabled: boolean;
    mode: 'none' | 'optional' | 'force';
    latestVersion: string;
    minSupportedVersion: string;
    releasesUrl: string;
    title: string;
    message: string;
    releaseNotes: string;
    forceButtonText: string;
    dismissButtonText: string;
    allowSkipVersion: boolean;
    checkIntervalMinutes: number;
  };
  desktopWindows: DesktopPlatformOverride;
  desktopLinux: DesktopPlatformOverride;
  desktopMacos: DesktopPlatformOverride;
}

export interface DesktopPlatformOverride {
  enabled: boolean;
  overrideGlobal: boolean;
  mode: 'none' | 'optional' | 'force';
  latestVersion: string;
  minSupportedVersion: string;
  downloadUrl: string;
  altDownloadUrl: string;
  rpmDownloadUrl: string;
  title: string;
  message: string;
  releaseNotes: string;
  allowSkipVersion: boolean;
}

export interface PlatformConfigResponse {
  config: PlatformConfig;
  defaults: PlatformConfig;
  updatedAt: string | null;
  updatedBy: string | null;
  changedCount?: number;
}

export type PlanId = 'free' | 'crystel_lite' | 'crystel';

export interface PlanLimits {
  maxFileUploadMb: number;
  maxImageUploadMb: number;
  maxVideoUploadMb: number;
  maxAudioUploadMb: number;
  maxReelVideoMb: number;
  maxReelDurationSeconds: number;
  maxStoryDurationSeconds: number;
  maxMessageLength: number;
  maxSpacesJoined: number;
  maxSpacesOwned: number;
  maxUsersPerGroup: number;
  messagesPerMinute: number;
  maxStreamQuality: '720p' | '1080p' | '1440p' | '4k';
  maxStreamFps: 30 | 60;
  includedBoosts: number;
  boostDiscountPct: number;
  zenuxsDriveBoostGb: number;
  customEmojisEverywhere: boolean;
  animatedAvatar: boolean;
  profileBanner: boolean;
  customProfileTheme: boolean;
  badgeEnabled: boolean;
  customSoundboard: boolean;
  hdAudio: boolean;
}

export interface PremiumPlan {
  id: PlanId;
  enabled: boolean;
  highlighted: boolean;
  sortOrder: number;
  name: string;
  tagline: string;
  badgeLabel: string;
  badgeColor: string;
  monthlyPriceInr: number;
  yearlyPriceInr: number;
  monthlyPriceUsd: number;
  yearlyPriceUsd: number;
  trialDays: number;
  features: string[];
  limits: PlanLimits;
}

export interface PlanSubscriber {
  userId: string;
  username: string;
  name: string | null;
  avatarUrl: string | null;
  planId: 'crystel_lite' | 'crystel';
  billingCycle: 'monthly' | 'yearly' | 'lifetime' | 'custom';
  status: string;
  grantedBy: string | null;
  note: string;
  startedAt: string | null;
  expiresAt: string | null;
}

export interface PlansResponse {
  plans: PremiumPlan[];
  defaults: PremiumPlan[];
  updatedAt: string | null;
  stats: {
    crystelLiteCount: number;
    crystelCount: number;
    totalPaid: number;
    mrrInr: number;
    mrrUsd: number;
  };
  subscribers: PlanSubscriber[];
}

export type AnalyticsRange = '1h' | '6h' | '24h' | '7d' | '30d' | '90d' | '365d' | 'all';

export interface AnalyticsResponse {
  range: string;
  granularity?: string;
  series: Array<{ date: string; label: string; users: number; spaces: number; posts: number; reels: number }>;
  engagement: {
    reelViews: number;
    totalLikes: number;
    totalComments: number;
    totalShares: number;
    totalSaves: number;
    postLikes: number;
    reelLikes: number;
  };
  channelTypes: Array<{ kind: string; count: number }>;
  topCreators: Array<{
    userId: string;
    username: string;
    name: string | null;
    avatarUrl: string | null;
    verified: boolean;
    followerCount: number;
    followingCount: number;
  }>;
  topSpaces: OverviewResponse['topSpaces'];
  funnel: {
    verifiedRate: number;
    privateRate: number;
    bannedRate: number;
    openSpaceRate: number;
  };
}

export interface ManagedUser {
  userId: string;
  username: string;
  name: string | null;
  bio: string | null;
  avatarUrl: string | null;
  verified: boolean;
  isBanned: boolean;
  banReason: string | null;
  isPrivate: boolean;
  isAdmin: boolean;
  followerCount: number;
  followingCount: number;
  createdAt: string | null;
}

export interface ManagedSpace {
  id: string;
  name: string;
  description: string | null;
  iconUrl: string | null;
  bannerUrl: string | null;
  ownerId: string;
  memberCount: number;
  visibility: 'open' | 'public' | 'unlisted' | 'private';
  category: string | null;
  verified: boolean;
  createdAt: string | null;
}

export interface ContentItem {
  id: string;
  type: 'posts' | 'reels';
  text: string;
  mediaUrl: string | null;
  videoUrl: string | null;
  likeCount: number;
  commentCount: number;
  viewCount: number;
  deleted: boolean;
  createdAt: string | null;
  author: {
    userId: string;
    username: string;
    name: string | null;
    avatarUrl: string | null;
    verified: boolean;
  };
}

export interface BotItem {
  id: string;
  name: string;
  description: string | null;
  avatarUrl: string | null;
  ownerId: string | null;
  ownerUsername: string | null;
  verified: boolean;
  disabled: boolean;
  createdAt: string | null;
}

export interface LiveVoiceResponse {
  totalParticipants: number;
  rooms: Array<{
    spaceId: string;
    spaceName: string;
    spaceIconUrl: string | null;
    channelId: string;
    channelName: string;
    participants: Array<{
      userId: string;
      username: string;
      name: string | null;
      avatarUrl: string | null;
      muted: boolean;
      deafened: boolean;
    }>;
  }>;
}

export interface SystemHealthResponse {
  checkedAt: string;
  services: Array<{
    name: string;
    status: 'healthy' | 'degraded' | 'down';
    httpCode: number | null;
    latencyMs: number;
  }>;
  redis: {
    status: string;
    dbSize: number;
    usedMemoryHuman: string;
    connectedClients: number;
  };
}

export interface AuditLogItem {
  id: string;
  actorId: string;
  actorUsername: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  details: Record<string, unknown>;
  ip: string | null;
  createdAt: string | null;
}

export const adminApi = {
  getZenuxsConfig: () =>
    apiFetch<{ clientId: string; authServer: string; scope?: string }>('/auth/zenuxs/config'),
  exchangeZenuxsCode: async (body: { code: string; codeVerifier: string; redirectUri: string }) => {
    const res = await apiFetch<{ admin: AdminUser; token: string }>('/auth/zenuxs/exchange', {
      method: 'POST',
      body: JSON.stringify(body),
    });
    if (res.token) setStoredToken(res.token);
    return res;
  },
  getMe: () => apiFetch<{ admin: AdminUser }>('/auth/me'),
  logout: async () => {
    await apiFetch('/auth/logout', { method: 'POST' }).catch(() => undefined);
    setStoredToken(null);
  },

  getOverview: () => apiFetch<OverviewResponse>('/admin/overview'),
  getAnalytics: (range: AnalyticsRange) => apiFetch<AnalyticsResponse>(`/admin/analytics?range=${range}`),
  getUsers: (params: { q?: string; filter?: string; page?: number }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.filter) qs.set('filter', params.filter);
    if (params.page) qs.set('page', String(params.page));
    return apiFetch<{ users: ManagedUser[]; total: number; page: number; limit: number }>(`/admin/users?${qs}`);
  },
  toggleUserVerify: (userId: string, value: boolean) =>
    apiFetch(`/admin/users/${encodeURIComponent(userId)}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    }),
  toggleUserBan: (userId: string, value: boolean, reason?: string) =>
    apiFetch(`/admin/users/${encodeURIComponent(userId)}/ban`, {
      method: 'PATCH',
      body: JSON.stringify({ value, reason }),
    }),
  toggleUserAdmin: (userId: string, value: boolean) =>
    apiFetch(`/admin/users/${encodeURIComponent(userId)}/admin`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    }),

  getSpaces: (params: { q?: string; visibility?: string }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.visibility) qs.set('visibility', params.visibility);
    return apiFetch<{ spaces: ManagedSpace[]; total: number }>(`/admin/spaces?${qs}`);
  },
  toggleSpaceVerify: (spaceId: string, value: boolean) =>
    apiFetch(`/admin/spaces/${encodeURIComponent(spaceId)}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    }),
  updateSpaceVisibility: (spaceId: string, visibility: 'open' | 'public' | 'unlisted' | 'private') =>
    apiFetch(`/admin/spaces/${encodeURIComponent(spaceId)}/visibility`, {
      method: 'PATCH',
      body: JSON.stringify({ visibility }),
    }),
  deleteSpace: (spaceId: string) =>
    apiFetch(`/admin/spaces/${encodeURIComponent(spaceId)}`, { method: 'DELETE' }),

  getContent: (params: { type: 'posts' | 'reels'; q?: string; showDeleted?: boolean }) => {
    const qs = new URLSearchParams({ type: params.type });
    if (params.q) qs.set('q', params.q);
    if (params.showDeleted) qs.set('showDeleted', 'true');
    return apiFetch<{ type: string; items: ContentItem[] }>(`/admin/content?${qs}`);
  },
  deleteContent: (type: 'posts' | 'reels', id: string) =>
    apiFetch(`/admin/content/${type}/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  restoreContent: (type: 'posts' | 'reels', id: string) =>
    apiFetch(`/admin/content/${type}/${encodeURIComponent(id)}/restore`, { method: 'POST' }),

  getBots: () => apiFetch<{ bots: BotItem[] }>('/admin/bots'),
  toggleBotVerify: (botId: string, value: boolean) =>
    apiFetch(`/admin/bots/${encodeURIComponent(botId)}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    }),
  toggleBotDisable: (botId: string, value: boolean) =>
    apiFetch(`/admin/bots/${encodeURIComponent(botId)}/disable`, {
      method: 'PATCH',
      body: JSON.stringify({ value }),
    }),

  getLiveVoice: () => apiFetch<LiveVoiceResponse>('/admin/voice/live'),
  getSystemHealth: () => apiFetch<SystemHealthResponse>('/admin/system/health'),
  getAuditLogs: () => apiFetch<{ logs: AuditLogItem[] }>('/admin/audit-logs'),

  getConfig: () => apiFetch<PlatformConfigResponse>('/admin/config'),
  updateConfig: (patch: Partial<{ [K in keyof PlatformConfig]: Partial<PlatformConfig[K]> }>) =>
    apiFetch<PlatformConfigResponse>('/admin/config', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
  resetConfig: (section?: keyof PlatformConfig) =>
    apiFetch<PlatformConfigResponse>('/admin/config/reset', {
      method: 'POST',
      body: JSON.stringify(section ? { section } : {}),
    }),

  getPlans: () => apiFetch<PlansResponse>('/admin/plans'),
  updatePlan: (id: PlanId, payload: Partial<Omit<PremiumPlan, 'id' | 'limits'>> & { limits?: Partial<PlanLimits> }) =>
    apiFetch<{ plan: PremiumPlan; plans: PremiumPlan[]; updatedAt: string }>(`/admin/plans/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  resetPlan: (id: PlanId) =>
    apiFetch<{ plan: PremiumPlan; plans: PremiumPlan[]; updatedAt: string }>(`/admin/plans/${id}/reset`, {
      method: 'POST',
    }),
  grantSubscription: (payload: {
    userId: string;
    planId: 'crystel_lite' | 'crystel';
    billingCycle: 'monthly' | 'yearly' | 'lifetime' | 'custom';
    durationDays?: number;
    note?: string;
  }) =>
    apiFetch<{ ok: boolean; userId: string; planId: string; expiresAt: string | null }>(
      '/admin/subscriptions/grant',
      { method: 'POST', body: JSON.stringify(payload) }
    ),
  revokeSubscription: (userId: string) =>
    apiFetch<{ ok: boolean }>(`/admin/subscriptions/${encodeURIComponent(userId)}/revoke`, {
      method: 'POST',
    }),

  getReelsMl: (days: 7 | 14 | 30 = 14) =>
    apiFetch<ReelsMlResponse>(`/admin/reels-ml?days=${days}`),
  backfillReelsEmbeddings: () =>
    apiFetch<{ ok: boolean; computed: number; skipped: number }>(
      '/admin/reels-ml/backfill-embeddings',
      { method: 'POST' }
    ),

  async downloadCsv(resource: 'users' | 'spaces' | 'audit-logs') {
    const token = getStoredToken();
    const res = await fetch(`${ADMIN_API_URL}/admin/export/${resource}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      credentials: 'include',
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nebron-${resource}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  },
};

export interface ReelsMlResponse {
  days: number;
  model: {
    version: string;
    isLearned: boolean;
    embeddingProvider: string;
    embeddingModel: string;
    accuracyPct: number | null;
    trainedSamples: number | null;
    readyForTraining: boolean;
    minSamplesForTraining: number;
  };
  summary: {
    totalReels: number;
    embeddedReels: number;
    unembeddedReels: number;
    embeddingCoveragePct: number;
    watchEventsInRange: number;
    allTimeImpressions: number;
    avgWatchSec: number;
    avgCompletionPct: number;
    completionRatePct: number;
    rewatchRatePct: number;
    fastSkipRatePct: number;
    notInterestedCount: number;
    totalInteractions: number;
    usersWithAffinity: number;
    usersWithSimilarity: number;
  };
  weights: Array<{ signal: string; weight: number; isPenalty: boolean }>;
  dailySeries: Array<{
    date: string;
    label: string;
    impressions: number;
    completions: number;
    rewatches: number;
    fastSkips: number;
    avgWatchSec: number;
    avgCompletionPct: number;
  }>;
  completionHistogram: Array<{ bucket: string; count: number }>;
  interactionsBreakdown: Array<{ type: string; count: number }>;
  embeddingBreakdown: Array<{ name: string; value: number }>;
  reelsTable: Array<{
    reelId: string;
    caption: string;
    authorId: string;
    embedded: boolean;
    embeddingProvider: string;
    embeddingDim: number;
    impressions: number;
    completions: number;
    rewatches: number;
    fastSkips: number;
    notInterested: number;
    avgCompletionPct: number;
    mlScore: number;
    updatedAt: string | null;
  }>;
  checkedAt: string;
}
