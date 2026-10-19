'use client';

// حذف عضو (فقط بی‌فعالیت) و غیرفعال‌سازی/فعال‌سازی دوباره

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Crown, Power, Trash2 } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { deleteMemberAction, setMemberStatusAction } from '@/features/rbac/actions/memberAdmin';
import { transferOwnershipAction } from '@/features/tenant/actions/membership';
import { TypeToConfirmDialog } from '@/components/ui/TypeToConfirmDialog';

export function MemberAdminActions({ tenantId, memberId, name, isActive, canTransfer = false }: {
  tenantId: string; memberId: string; name: string; isActive: boolean; canTransfer?: boolean;
}) {
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const remove = async () => {
    if (!await confirmAction(`عضو «${name}» حذف شود؟ فقط عضوی که در شرکت هیچ سابقه‌ای (سند، فاکتور، تراکنش…) ثبت نکرده حذف‌شدنی است.`)) return;
    setError(null);
    start(async () => {
      const r = await deleteMemberAction(tenantId, memberId);
      if (r.status === 'error') return setError(r.message);
      // موفقیت: خود اکشن به فهرست اعضا هدایت می‌کند
    });
  };
  const toggle = async () => {
    if (isActive && !await confirmAction(`دسترسی «${name}» به شرکت قطع شود؟ تاریخچه‌ی او حفظ می‌شود و بعداً می‌توانید دوباره فعالش کنید.`)) return;
    setError(null);
    start(async () => {
      const r = await setMemberStatusAction(tenantId, memberId, !isActive);
      if (r.status === 'error') return setError(r.message);
      router.refresh();
    });
  };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap justify-end gap-2">
        <Button size="sm" variant="outline" onClick={toggle} loading={pending} iconStart={<Power size={14} />}>
          {isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی دوباره'}
        </Button>
        {canTransfer && isActive && (
          <Button size="sm" variant="outline" onClick={() => setTransferOpen(true)} iconStart={<Crown size={14} />}>انتقال مالکیت</Button>
        )}
        <Button size="sm" variant="ghost" onClick={remove} loading={pending} iconStart={<Trash2 size={14} />}>حذف عضو</Button>
      </div>
      {transferOpen && (
        <TypeToConfirmDialog
          title="انتقال مالکیت شرکت"
          confirmText={name}
          actionLabel="انتقال مالکیت"
          pending={pending}
          error={transferError}
          onClose={() => setTransferOpen(false)}
          onConfirm={() => start(async () => {
            setTransferError(null);
            const r = await transferOwnershipAction(tenantId, memberId);
            if (r.status === 'error') return setTransferError(r.message);
            setTransferOpen(false);
            router.refresh();
          })}
          description={<>مالکیت شرکت به <b>«{name}»</b> منتقل می‌شود. شما با نقش <b>«مدیر»</b> در شرکت می‌مانید ولی دیگر مالک نیستید و این کار را فقط مالک جدید می‌تواند برگرداند.</>}
        />
      )}
      {error && <Alert variant="danger">{error}</Alert>}
    </div>
  );
}
