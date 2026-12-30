'use client';

import { useAdmin } from '@/components/admin-shell';
import { PlansPanel } from '@/components/plans-panel';

export default function Page() {
  const { notify } = useAdmin();
  return <PlansPanel notify={notify} />;
}
