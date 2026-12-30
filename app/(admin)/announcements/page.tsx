'use client';

import { useAdmin } from '@/components/admin-shell';
import { AnnouncementsPanel } from '@/components/announcements-panel';

export default function Page() {
  const { notify } = useAdmin();
  return <AnnouncementsPanel notify={notify} />;
}
