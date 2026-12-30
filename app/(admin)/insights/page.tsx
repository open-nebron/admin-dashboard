'use client';

import { useAdmin } from '@/components/admin-shell';
import { InsightsPanel } from '@/components/insights-panel';

export default function Page() {
  const { notify, openUser } = useAdmin();
  return <InsightsPanel onOpenUser={openUser} notify={notify} />;
}
