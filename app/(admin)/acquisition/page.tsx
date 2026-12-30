'use client';

import { useAdmin } from '@/components/admin-shell';
import { AcquisitionPanel } from '@/components/acquisition-panel';

export default function Page() {
  const { notify, openSpace } = useAdmin();
  return <AcquisitionPanel onOpenSpace={openSpace} notify={notify} />;
}
