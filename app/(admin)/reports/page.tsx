'use client';

import { useAdmin } from '@/components/admin-shell';
import { ReportsPanel } from '@/components/reports-panel';

export default function Page() {
  const { notify, openUser } = useAdmin();
  return <ReportsPanel onOpenUser={openUser} notify={notify} />;
}
