'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { deleteBOMAction } from '@/features/manufacturing/actions';

export function DeleteBOMButton({ tenantId, id }: { tenantId: string; id: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function onClick() {
    if (!await confirmAction('این فرمول حذف شود؟')) return;
    startTransition(async () => {
      const r = await deleteBOMAction(tenantId, id);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/manufacturing/boms`);
    });
  }

  return (
    <Button variant="outline" size="sm" loading={pending} onClick={onClick} iconStart={<Trash2 size={13} />}>
      حذف
    </Button>
  );
}
