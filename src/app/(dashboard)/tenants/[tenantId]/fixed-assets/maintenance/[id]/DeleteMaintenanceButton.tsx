'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { deleteMaintenanceAction } from '@/features/fixedassets/actions';

type Props = { tenantId: string; id: string; maintNo: string };

export function DeleteMaintenanceButton({ tenantId, id, maintNo }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function onDelete() {
    if (!await confirmAction(`تعمیر ${maintNo} حذف شود؟`)) return;
    startTransition(async () => {
      const r = await deleteMaintenanceAction(tenantId, id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/fixed-assets/maintenance`);
    });
  }

  return (
    <Button variant="ghost" size="sm" onClick={onDelete} loading={pending} iconStart={<Trash2 size={13} />}>
      حذف
    </Button>
  );
}
