'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Send, X } from 'lucide-react';
import { Button } from '@/components/ui';
import { postReceiptAction, cancelReceiptAction } from '@/features/manufacturing/actions';
import type { ProductionReceiptStatus } from '@/features/manufacturing/types';

type Props = {
  tenantId: string;
  receiptId: string;
  status: ProductionReceiptStatus;
};

export function ReceiptActions({ tenantId, receiptId, status }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function doPost() {
    if (!await confirmAction('این رسید ثبت دائم شود؟ سند حسابداری به‌طور خودکار صادر خواهد شد و پیشرفت سفارش به‌روز می‌شود.')) return;
    startTransition(async () => {
      const r = await postReceiptAction(tenantId, receiptId);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.refresh();
    });
  }

  async function doCancel() {
    if (!await confirmAction('این رسید لغو شود؟')) return;
    startTransition(async () => {
      const r = await cancelReceiptAction(tenantId, receiptId);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <div className="flex gap-2">
      {status === 'draft' && (
        <Button size="sm" onClick={doPost} loading={pending} iconStart={<Send size={13} />}>
          ثبت دائم
        </Button>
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
