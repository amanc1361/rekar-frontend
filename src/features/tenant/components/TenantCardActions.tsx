'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { TypeToConfirmDialog } from '@/components/ui/TypeToConfirmDialog';
import { deleteTenantAction } from '../actions';

/** ویرایش و حذف شرکت روی کارت فهرست شرکت‌ها — فقط برای مالک */
export function TenantCardActions({ tenantId, tenantName }: { tenantId: string; tenantName: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const remove = (typed: string) =>
    start(async () => {
      setError(null);
      const r = await deleteTenantAction(tenantId, typed);
      if (r.status === 'error') return setError(r.message);
      setOpen(false);
      router.refresh();
    });
  const btn = 'flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--interactive-hover)]';
  return (
    <>
      <div className="flex items-center gap-1">
        <Link href={`/tenants/${tenantId}/settings`} className={`${btn} hover:text-[var(--text-primary)]`}>
          <Pencil size={13} /> ویرایش
        </Link>
        <button type="button" onClick={() => setOpen(true)} className={`${btn} hover:text-[var(--danger)]`}>
          <Trash2 size={13} /> حذف
        </button>
      </div>
      {open && (
        <TypeToConfirmDialog
          title="حذف کامل شرکت"
          confirmText={tenantName}
          actionLabel="حذف شرکت و همه‌ی داده‌هایش"
          pending={pending}
          error={error}
          onConfirm={remove}
          onClose={() => setOpen(false)}
          description={<>شرکت <b>«{tenantName}»</b> با <b>همه‌ی داده‌هایش</b> حذف می‌شود: همه‌ی سال‌های مالی و اسناد، کدینگ، کالاها و انبارها، اشخاص، فاکتورها، اشتراک، و دسترسی همه‌ی کاربران به این شرکت. حساب کاربری افراد باقی می‌ماند. این کار برگشت‌پذیر نیست.</>}
        />
      )}
    </>
  );
}
