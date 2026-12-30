'use client';

import { useAdmin } from '@/components/admin-shell';
import { ConfigPanel } from '@/components/config-panel';

export default function Page() {
  const { notify } = useAdmin();
  return <ConfigPanel notify={notify} />;
}
