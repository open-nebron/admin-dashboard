'use client';

import { useAdmin } from '@/components/admin-shell';
import { ReelsMlPanel } from '@/components/reels-ml-panel';

export default function Page() {
  const { notify } = useAdmin();
  return <ReelsMlPanel notify={notify} />;
}
