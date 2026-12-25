# Nebron Admin Dashboard

Open-source command center and analytics console for **Nebron** (`admin.nebron.live`), powered by **`open-nebron/admin-api`**.

## Highlights
- **Zenuxs OAuth (PKCE)** sign-in with strict admin role enforcement.
- **Executive Overview**: 8 live KPI cards, 30-day growth area chart, visibility distribution donut, top spaces, and live voice counters.
- **Advanced Analytics**: `7D` / `30D` / `90D` range switcher, daily signups & content bar chart, engagement totals, channel types breakdown, top creators leaderboard, and verification/privacy funnel.
- **Users Management**: Search, filter (`All`, `Verified`, `Banned`, `Private`, `Admins`), verify/unverify, ban/unban with reason modal, admin role toggle, and CSV export.
- **Spaces Management**: Search, visibility filter (`Open`, `Public`, `Unlisted`, `Private`), live visibility switcher, verify toggle, open-community shortcut, safe deletion, and CSV export.
- **Content Moderation**: Browse posts & reels with thumbnails, search, soft-delete, and restore.
- **Bots & Apps**: Inspect registered bots, owners, verify, and disable/enable controls.
- **Live Voice Monitor**: Real-time active voice rooms & participants with auto-refresh.
- **System Health Matrix**: Live latency & health status across all Nebron microservices plus Redis stats.
- **Immutable Audit Logs**: Complete history of admin mutations with CSV export.

## Quick Start
```bash
cp .env.example .env.local
npm install
npm run dev
```

## License
MIT © Nebron / Zenuxs
