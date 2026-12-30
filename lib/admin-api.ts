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

  // Advanced Admin API (12-feature suite)
  getMyRole: () => apiFetch<{ userId: string; role: AdminRole; capabilities: string[] }>('/admin/me/role'),
  globalSearch: (q: string) =>
    apiFetch<GlobalSearchResponse>(`/admin/search?q=${encodeURIComponent(q)}`),

  getUserDetail: (userId: string) =>
    apiFetch<UserDetailResponse>(`/admin/users/${encodeURIComponent(userId)}/detail`),
  revokeUserSessions: (userId: string) =>
    apiFetch<{ ok: boolean; revoked: number }>(`/admin/users/${encodeURIComponent(userId)}/revoke-sessions`, {
      method: 'POST',
    }),
  suspendUser: (userId: string, hours: number | null, reason?: string) =>
    apiFetch<{ ok: boolean; suspendedUntil: string | null }>(
      `/admin/users/${encodeURIComponent(userId)}/suspend`,
      { method: 'PATCH', body: JSON.stringify({ hours, reason }) }
    ),
  addUserNote: (userId: string, text: string) =>
    apiFetch<{ note: AdminNote }>(`/admin/users/${encodeURIComponent(userId)}/notes`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  getSpaceDetail: (spaceId: string) =>
    apiFetch<SpaceDetailResponse>(`/admin/spaces/${encodeURIComponent(spaceId)}/detail`),
  revokeSpaceInvite: (spaceId: string, code: string) =>
    apiFetch<{ ok: boolean }>(
      `/admin/spaces/${encodeURIComponent(spaceId)}/invites/${encodeURIComponent(code)}`,
      { method: 'DELETE' }
    ),
  transferSpaceOwner: (spaceId: string, newOwnerId: string) =>
    apiFetch<{ ok: boolean }>(`/admin/spaces/${encodeURIComponent(spaceId)}/transfer-owner`, {
      method: 'PATCH',
      body: JSON.stringify({ newOwnerId }),
    }),

  getAcquisition: (days: 7 | 30 | 90 = 30) =>
    apiFetch<AcquisitionResponse>(`/admin/acquisition?days=${days}`),

  getReports: (status = 'all') =>
    apiFetch<ReportsResponse>(`/admin/reports?status=${encodeURIComponent(status)}`),
  updateReport: (
    id: string,
    payload: {
      status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
      moderatorNote?: string;
      action?: 'none' | 'ban_user' | 'delete_target';
    }
  ) =>
    apiFetch<{ ok: boolean }>(`/admin/reports/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  banHashtag: (tag: string, reason?: string) =>
    apiFetch<{ ok: boolean; tag: string }>('/admin/banned-hashtags', {
      method: 'POST',
      body: JSON.stringify({ tag, reason }),
    }),
  unbanHashtag: (tag: string) =>
    apiFetch<{ ok: boolean }>(`/admin/banned-hashtags/${encodeURIComponent(tag)}`, {
      method: 'DELETE',
    }),

  bulkAction: (payload: {
    resource: 'users' | 'spaces' | 'bots';
    action: 'verify' | 'unverify' | 'ban' | 'unban' | 'disable' | 'enable' | 'delete';
    ids: string[];
  }) =>
    apiFetch<{ ok: boolean; affected: number }>('/admin/bulk', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  moderateVoice: (payload: {
    spaceId: string;
    channelId: string;
    userId: string;
    serverMuted?: boolean;
    serverDeafened?: boolean;
  }) =>
    apiFetch<{ ok: boolean }>('/admin/voice/moderate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  kickVoice: (payload: { spaceId: string; channelId: string; userId: string }) =>
    apiFetch<{ ok: boolean }>('/admin/voice/kick', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAnnouncements: () => apiFetch<{ announcements: AnnouncementItem[] }>('/admin/announcements'),
  createAnnouncement: (payload: {
    title: string;
    message: string;
    severity: 'info' | 'warning' | 'critical' | 'release';
    audience: 'all' | 'web' | 'desktop' | 'mobile' | 'admins';
    dismissible: boolean;
    ctaLabel?: string;
    ctaUrl?: string;
    expiresAt?: string | null;
  }) =>
    apiFetch<{ ok: boolean; id: string }>('/admin/announcements', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  toggleAnnouncement: (id: string, active: boolean) =>
    apiFetch<{ ok: boolean }>(`/admin/announcements/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ active }),
    }),
  deleteAnnouncement: (id: string) =>
    apiFetch<{ ok: boolean }>(`/admin/announcements/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  getBotAbuse: () => apiFetch<{ bots: BotAbuseItem[] }>('/admin/bots/abuse'),
  revokeBotToken: (botId: string) =>
    apiFetch<{ ok: boolean }>(`/admin/bots/${encodeURIComponent(botId)}/revoke-token`, {
      method: 'POST',
    }),

  getObservability: () => apiFetch<ObservabilityResponse>('/admin/observability'),

  getRbac: () => apiFetch<RbacResponse>('/admin/rbac'),
  updateAdminRole: (userId: string, role: AdminRole) =>
    apiFetch<{ ok: boolean; userId: string; role: AdminRole }>(
      `/admin/rbac/${encodeURIComponent(userId)}`,
      { method: 'PUT', body: JSON.stringify({ role }) }
    ),

  searchAuditLogs: (params: { q?: string; action?: string; actor?: string; targetType?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.action) qs.set('action', params.action);
    if (params.actor) qs.set('actor', params.actor);
    if (params.targetType && params.targetType !== 'all') qs.set('targetType', params.targetType);
    if (params.limit) qs.set('limit', String(params.limit));
    return apiFetch<{ logs: AuditLogItem[] }>(`/admin/audit-logs/search?${qs}`);
  },
  getInsights: (days: 7 | 14 | 30 | 90 = 30) =>
    apiFetch<InsightsResponse>(`/admin/insights?days=${days}`),
  getSpacesAnalytics: (days: 7 | 14 | 30 | 90 = 30) =>
    apiFetch<SpacesAnalyticsResponse>(`/admin/spaces/analytics?days=${days}`),
  getSocialMediaStats: () =>
    apiFetch<SocialMediaStatsResponse>('/admin/social-media-stats'),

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

export type AdminRole = 'super_admin' | 'moderator' | 'support' | 'analyst';

export interface GlobalSearchResponse {
  users: Array<{
    userId: string;
    username: string;
    name: string | null;
    avatarUrl: string | null;
    verified: boolean;
    isBanned: boolean;
  }>;
  spaces: Array<{
    id: string;
    name: string;
    iconUrl: string | null;
    memberCount: number;
    verified: boolean;
  }>;
  bots: Array<{
    botId: string;
    name: string;
    avatarUrl: string | null;
    verified: boolean;
    disabled: boolean;
  }>;
  reports: Array<{
    id: string;
    targetType: string;
    targetId: string;
    reason: string;
    status: string;
  }>;
}

export interface AdminNote {
  id: string;
  authorUsername: string;
  text: string;
  createdAt: string | null;
}

export interface UserDetailResponse {
  user: {
    userId: string;
    username: string;
    name: string | null;
    bio: string | null;
    email: string | null;
    avatarUrl: string | null;
    verified: boolean;
    isBanned: boolean;
    banReason: string | null;
    suspendedUntil: string | null;
    suspendReason: string | null;
    isPrivate: boolean;
    isAdmin: boolean;
    adminRole: AdminRole | null;
    followerCount: number;
    followingCount: number;
    connectedAccounts: Array<{
      provider?: string;
      username?: string;
      displayName?: string;
      profileUrl?: string;
      verified?: boolean;
    }>;
    signupPlatform: string | null;
    signupReferrer: string | null;
    signupInviteCode: string | null;
    signupSpaceId: string | null;
    signupSpaceName: string | null;
    signupAttributedAt: string | null;
    createdAt: string | null;
    lastLoginAt: string | null;
  };
  stats: { posts: number; reels: number; stories: number; spaces: number };
  subscription: {
    planId: string;
    billingCycle: string | null;
    expiresAt: string | null;
    grantedBy: string | null;
    active: boolean;
  } | null;
  sessions: Array<{
    id: string;
    userAgent: string | null;
    ip: string | null;
    createdAt: string | null;
    lastUsedAt: string | null;
    expiresAt: string | null;
  }>;
  spaces: Array<{
    spaceId: string;
    name: string;
    iconUrl: string | null;
    memberCount: number;
    verified: boolean;
    joinedAt: string | null;
  }>;
  reports: Array<{
    id: string;
    reason: string;
    targetType: string;
    status: string;
    createdAt: string | null;
  }>;
  notes: AdminNote[];
}

export interface SpaceDetailResponse {
  space: {
    id: string;
    name: string;
    description: string | null;
    iconUrl: string | null;
    bannerUrl: string | null;
    visibility: string;
    category: string | null;
    verified: boolean;
    memberCount: number;
    ownerId: string | null;
    createdAt: string | null;
  };
  owner: {
    userId: string;
    username: string;
    name: string | null;
    avatarUrl: string | null;
    verified: boolean;
  } | null;
  stats: {
    channels: number;
    textChannels: number;
    voiceChannels: number;
    categories: number;
    roles: number;
    bans: number;
    signupsViaSpace: number;
    voiceMinutes30d?: number;
    messages30d?: number;
    joins30d?: number;
    leaves30d?: number;
    reactions30d?: number;
  };
  dailyStats?: Array<{
    date: string;
    label: string;
    voiceMinutes: number;
    messages: number;
    activeMembers: number;
    joins: number;
    leaves: number;
  }>;
  recentAuditLogs?: Array<{
    id: string;
    action: string;
    actorId: string | null;
    targetId: string | null;
    createdAt: string | null;
  }>;
  invites: Array<{
    code: string;
    creatorId: string | null;
    uses: number;
    maxUses: number | null;
    expiresAt: string | null;
    revokedAt: string | null;
    createdAt: string | null;
  }>;
  bots: Array<{
    botId: string;
    name: string;
    avatarUrl: string | null;
    verified: boolean;
    disabled: boolean;
  }>;
  signups: Array<{
    userId: string;
    username: string;
    name: string | null;
    avatarUrl: string | null;
    inviteCode: string | null;
    platform: string | null;
    createdAt: string | null;
  }>;
}

export interface AcquisitionResponse {
  days: number;
  totalUsers: number;
  signupsInRange: number;
  spaceInviteSignupsInRange: number;
  byPlatform: Array<{ platform: string; count: number }>;
  bySpace: Array<{ spaceId: string; spaceName: string; count: number }>;
  byReferrer: Array<{ referrer: string; count: number }>;
  dailySeries: Array<{ date: string; label: string; total: number; spaceInvite: number }>;
  topInvites: Array<{ code: string; spaceId: string; spaceName: string; uses: number; revoked: boolean }>;
  retention: {
    d1Pct: number;
    d1Eligible: number;
    d7Pct: number;
    d7Eligible: number;
    d30Pct: number;
    d30Eligible: number;
  };
}

export interface ReportItem {
  id: string;
  targetType: string;
  targetId: string;
  reason: string;
  details: string | null;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  moderatorNote: string | null;
  reviewedBy: string | null;
  reporter: { userId: string; username: string; name: string | null; avatarUrl: string | null } | null;
  targetOwner: { userId: string; username: string; name: string | null; avatarUrl: string | null } | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface ReportsResponse {
  reports: ReportItem[];
  counts: Record<string, number>;
  bannedHashtags: Array<{ tag: string; reason: string | null; createdAt: string | null }>;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'release';
  audience: 'all' | 'web' | 'desktop' | 'mobile' | 'admins';
  dismissible: boolean;
  active: boolean;
  ctaLabel: string | null;
  ctaUrl: string | null;
  createdBy: string | null;
  createdAt: string | null;
  expiresAt: string | null;
}

export interface BotAbuseItem {
  botId: string;
  name: string;
  avatarUrl: string | null;
  ownerId: string | null;
  ownerUsername: string | null;
  verified: boolean;
  disabled: boolean;
  installs: number;
  actions24h: number;
  errors24h: number;
  lastActionAt: string | null;
  totalMessages: number;
  totalApiCalls: number;
  createdAt: string | null;
}

export interface ObservabilityResponse {
  runtime: { uptimeSec: number; rssMb: number; heapUsedMb: number; nodeVersion: string };
  databases: Array<{
    name: string;
    collections: number;
    objects: number;
    dataSizeMb: number;
    storageSizeMb: number;
  }>;
  redis: Record<string, string>;
  latencies: Array<{ name: string; status: string; httpCode: number; latencyMs: number }>;
  recentErrors: Array<{
    id: string;
    source: string;
    action: string;
    message: string;
    createdAt: string | null;
  }>;
  checkedAt: string;
}

export interface RbacResponse {
  admins: Array<{
    userId: string;
    username: string;
    name: string | null;
    avatarUrl: string | null;
    role: AdminRole;
    isEnvOwner: boolean;
  }>;
  roles: Array<{ id: AdminRole; label: string; description: string }>;
}

export type PlatformCategoryId = 'desktop_app' | 'desktop_web' | 'mobile_app' | 'mobile_web' | 'api_other';

export interface PlatformCategoryRow {
  id: PlatformCategoryId;
  label: string;
  count: number;
  pct: number;
  children: Array<{
    os: string;
    count: number;
    pctOfTotal: number;
    pctOfCategory: number;
  }>;
}

export interface PlatformShareBucket {
  total: number;
  categories: PlatformCategoryRow[];
}

export interface InsightUserRow {
  userId: string;
  username: string;
  name: string | null;
  avatarUrl: string | null;
  verified: boolean;
  isBanned: boolean;
  lastActiveAt: string | null;
  status: 'online' | 'active_1h' | 'active_24h' | 'active_7d' | 'dormant' | 'never';
  primaryCategory: PlatformCategoryId | null;
  primaryCategoryLabel: string | null;
  primaryOs: string | null;
  primaryBrowser: string | null;
  appVersion: string | null;
  sessionCount: number;
  deviceCategories: PlatformCategoryId[];
  createdAt: string | null;
}

export interface InsightsResponse {
  days: number;
  chat: {
    series: Array<{
      date: string;
      label: string;
      messagesSent: number;
      conversationsActive: number;
      callsMade: number;
      callMinutes: number;
      dau: number;
      wau: number;
      mau: number;
      stickinessPct: number;
      msgsPerDau: number;
    }>;
    summary: {
      totalMessages: number;
      todayMessages: number;
      avgDailyMessages: number;
      peakDay: { date: string; messages: number } | null;
      totalCalls: number;
      totalCallMinutes: number;
      avgStickinessPct: number;
      latestDau: number;
      latestWau: number;
      latestMau: number;
    };
  };
  platformShare: {
    primaryUsers: PlatformShareBucket;
    reachUsers: PlatformShareBucket;
    sessions: PlatformShareBucket;
  };
  browsers: Array<{ name: string; count: number; pct: number }>;
  desktopVersions: Array<{ version: string; users: number; pct: number }>;
  multiDevice: {
    singleDeviceUsers: number;
    multiDeviceUsers: number;
    multiDevicePct: number;
    distribution: Array<{ devices: number; users: number }>;
  };
  activityHeatmap: number[][];
  peakHours: Array<{ hour: number; label: string; count: number }>;
  presence: {
    online5m: number;
    active1h: number;
    active24h: number;
    active7d: number;
    dormant: number;
    neverSeen: number;
    totalUsers: number;
  };
  users: InsightUserRow[];
  checkedAt: string;
}

export interface SpacesAnalyticsResponse {
  days: number;
  totals: {
    spaces: number;
    voiceMinutes: number;
    messages: number;
    joins: number;
    leaves: number;
    reactions: number;
    channels: number;
    voiceChannels: number;
    textChannels: number;
    announcementChannels: number;
    forumChannels: number;
  };
  dailySeries: Array<{
    date: string;
    label: string;
    voiceMinutes: number;
    messages: number;
    joins: number;
    leaves: number;
    activeMembers: number;
    reactions: number;
  }>;
  leaderboard: Array<{
    spaceId: string;
    name: string;
    iconUrl: string | null;
    verified: boolean;
    visibility: string;
    category: string | null;
    memberCount: number;
    voiceMinutes: number;
    messagesTotal: number;
    joins: number;
    leaves: number;
    netJoins: number;
    reactions: number;
    peakActiveMembers: number;
  }>;
  topChannels: Array<{
    channelId: string;
    channelName: string;
    kind: string;
    spaceId: string;
    spaceName: string;
    messages: number;
    uniqueAuthorsMax: number;
  }>;
  recentAuditLogs: Array<{
    id: string;
    spaceId: string;
    spaceName: string;
    action: string;
    actorId: string | null;
    targetId: string | null;
    createdAt: string | null;
  }>;
}

export interface SocialMediaStatsResponse {
  storage: {
    totalFiles: number;
    totalMb: number;
    byType: Array<{ type: string; count: number; mb: number }>;
    topUsers: Array<{
      userId: string;
      username: string;
      name: string | null;
      avatarUrl: string | null;
      verified: boolean;
      files: number;
      mb: number;
    }>;
    recent: Array<{
      id: string;
      user: { userId: string; username: string; name: string | null; avatarUrl: string | null; verified: boolean };
      mediaType: string;
      mimeType: string;
      mb: number;
      url: string | null;
      createdAt: string | null;
    }>;
  };
  social: {
    profileVisits: number;
    follows: number;
    unfollows: number;
    netFollows: number;
    totalShares: number;
    sharesByType: Array<{ type: string; count: number }>;
    topVisited: Array<{
      userId: string;
      username: string;
      name: string | null;
      avatarUrl: string | null;
      verified: boolean;
      visits: number;
      uniqueVisitors: number;
    }>;
  };
  stickerPacks: Array<{
    id: string;
    name: string;
    description: string | null;
    isPublic: boolean;
    installCount: number;
    usageCount: number;
    shareCode: string | null;
    coverUrl: string | null;
    createdAt: string | null;
  }>;
  verificationRequests: Array<{
    id: string;
    userId: string;
    status: string;
    reason: string | null;
    createdAt: string | null;
  }>;
}
