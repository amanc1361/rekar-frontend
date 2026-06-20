'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Send, X, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { postIssueAction, cancelIssueAction, deleteIssueAction } from '@/features/manufacturing/actions';
import type { MaterialIssueStatus } from '@/features/manufacturing/types';

type Props = {
  tenantId: string;
  issueId: string;
  status: MaterialIssueStatus;
};

export function IssueActions({ tenantId, issueId, status }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function doPost() {
    if (!confirm('این حواله ثبت قطعی شود؟ سند حسابداری به‌طور خودکار صادر خواهد شد.')) return;
    startTransition(async () => {
      const r = await postIssueAction(tenantId, issueId);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.refresh();
    });
  }

  function doCancel() {
    if (!confirm('این حواله لغو شود؟')) return;
    startTransition(async () => {
      const r = await cancelIssueAction(tenantId, issueId);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.refresh();
    });
  }

  function doDelete() {
    if (!confirm('این حواله حذف شود؟')) return;
    startTransition(async () => {
      const r = await deleteIssueAction(tenantId, issueId);
      if (r.status === 'error') {
        alert(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/manufacturing/material-issues`);
    });
  }

  return (
    <div className="flex gap-2">
      {status === 'draft' && (
        <>
          <Button size="sm" onClick={doPost} loading={pending} iconStart={<Send size={13} />}>
            ثبت قطعی
          </Button>
          <Button variant="outline" size="sm" onClick={doDelete} loading={pending} iconStart={<Trash2 size={13} />}>
            حذف
          </Button>
        </>
      )}
      {status === 'posted' && (
        <Button variant="ghost" size="sm" onClick={doCancel} loading={pending} iconStart={<X size={13} />}>
          لغو
        </Button>
      )}
    </div>
  );
}
