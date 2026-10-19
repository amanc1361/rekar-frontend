'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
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
  const [error, setError] = useState<string | null>(null);

  async function doPost() {
    if (!await confirmAction('این حواله ثبت دائم شود؟ سند حسابداری به‌طور خودکار صادر خواهد شد.')) return;
    startTransition(async () => {
      const r = await postIssueAction(tenantId, issueId);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.refresh();
    });
  }

  async function doCancel() {
    if (!await confirmAction('این حواله لغو شود؟')) return;
    startTransition(async () => {
      const r = await cancelIssueAction(tenantId, issueId);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.refresh();
    });
  }

  async function doDelete() {
    if (!await confirmAction('این حواله حذف شود؟')) return;
    startTransition(async () => {
      const r = await deleteIssueAction(tenantId, issueId);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/manufacturing/material-issues`);
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
      {status === 'draft' && (
        <>
          <Button size="sm" onClick={doPost} loading={pending} iconStart={<Send size={13} />}>
            ثبت دائم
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
      {error && <p className="max-w-sm text-sm text-[var(--text-danger)]" role="alert">{error}</p>}
    </div>
  );
}
