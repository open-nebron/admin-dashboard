'use client';

import { useAdmin } from '@/components/admin-shell';
import { OpsPanel } from '@/components/ops-panel';

export default function Page() {
  const { notify } = useAdmin();
  return <OpsPanel notify={notify} />;
}
