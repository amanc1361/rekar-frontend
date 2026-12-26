import { notFound } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { requirePermission } from '@/features/rbac/server/guard';
import { getVoucherAction } from '@/features/treasury/core/actions';
import { VOUCHER_LABEL, type VoucherKind } from '@/features/treasury/core/types';
import { VoucherForm } from '@/features/treasury/vouchers/VoucherForm';

export const metadata = { title: 'ویرایش قبض' };

export default async function EditVoucherPage({ params }: { params: Promise<{ tenantId: string; kind: string; id: string }> }) {
  const { tenantId, kind, id } = await params;
  if (kind !== 'receipt' && kind !== 'payment') notFound();
  await requirePermission(tenantId, 'treasury:voucher:update');
  const r = await getVoucherAction(kind, tenantId, id);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">ویرایش {VOUCHER_LABEL[kind as VoucherKind]}</h1>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> :
        r.data.status !== 'posted' || r.data.journal_status === 'final' || r.data.register_shift_id ?
          <Alert variant="warning">این قبض قابل ویرایش نیست. برای اصلاح آن، قبض را ابطال و قبض جدید ثبت کنید.</Alert> :
          <VoucherForm tenantId={tenantId} kind={kind} voucher={r.data} />}
    </TenantModulePageContainer>
  );
}
