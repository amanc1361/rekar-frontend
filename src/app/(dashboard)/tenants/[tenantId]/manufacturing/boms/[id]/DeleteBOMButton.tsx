'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { deleteBOMAction } from '@/features/manufacturing/actions';

export function DeleteBOMButton({ tenantId, id }: { tenantId: string; id: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    if (!await confirmAction('این فرمول حذف شود؟')) return;
    startTransition(async () => {
      const r = await deleteBOMAction(tenantId, id);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/manufacturing/boms`);
    });
  }

  return (
    <span className="inline-flex flex-col items-end gap-1">
      <Button variant="outline" size="sm" loading={pending} onClick={onClick} iconStart={<Trash2 size={13} />}>
        حذف
      </Button>
      {error && <span className="max-w-xs text-sm text-[var(--text-danger)]" role="alert">{error}</span>}
    </span>
  );
}
