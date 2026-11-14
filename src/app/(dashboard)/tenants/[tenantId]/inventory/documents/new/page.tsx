import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { TransactionForm } from '@/features/inventory/transactions/TransactionForm';
import { DIRECTION_LABEL, type Direction } from '@/features/inventory/transactions/types';
import { loadFormData } from '../formData';

export const metadata = { title: 'سند انبار جدید' };

type Props = { params: Promise<{ tenantId: string }>; searchParams: Promise<{ direction?: string; type?: string }> };

export default async function NewDocumentPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const direction: Direction = sp.direction === 'issue' ? 'issue' : 'receipt';
  const presetTypeCode = direction === 'issue' && sp.type === 'INV_I_TRANSFER' ? 'INV_I_TRANSFER' : undefined;
  const transfer = presetTypeCode === 'INV_I_TRANSFER';
  const data = await loadFormData(tenantId, direction);
  const transferAvailable = !transfer || data.types.some((type) => type.code === 'INV_I_TRANSFER' && type.requires_destination_warehouse);
  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">{transfer ? 'انتقال بین انبارها' : `${DIRECTION_LABEL[direction]} جدید`}</h1>
      </div>
      {data.error ? <Alert variant="danger">{data.error}</Alert> : !transferAvailable ? (
        <Alert variant="danger">نوع عملیات «انتقال بین انبارها» فعال نیست؛ تنظیمات انواع عملیات انبار را بررسی کنید.</Alert>
      ) : (
        <TransactionForm tenantId={tenantId} direction={direction} types={data.types} warehouses={data.warehouses} projects={data.projects} costCenters={data.costCenters} fiscalYear={data.fiscalYear} presetTypeCode={presetTypeCode} />
      )}
    </TenantModulePageContainer>
  );
}
