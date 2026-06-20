import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getChequeCalendarAction } from '@/features/accounting/actions';
import { Alert } from '@/components/ui';
import { ChequeCalendarClient } from './ChequeCalendarClient';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ month?: string }>;
};

export const metadata = { title: 'تقویم سررسید چک' };

export default async function ChequeCalendarPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  // محدوده ماه — اگر داده نشده، ۹۰ روز آینده
  const now = new Date();
  let from: Date, to: Date;
  if (sp.month) {
    const [y, m] = sp.month.split('-').map(Number);
    from = new Date(y, m - 1, 1);
    to = new Date(y, m, 0);
  } else {
    from = new Date(now);
    from.setDate(now.getDate() - 30);
    to = new Date(now);
    to.setDate(now.getDate() + 90);
  }

  const fromStr = from.toISOString().slice(0, 10);
  const toStr = to.toISOString().slice(0, 10);

  const r = await getChequeCalendarAction(tenantId, fromStr, toStr);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      {r.status === 'error' ? (
        <Alert variant="danger">{r.message}</Alert>
      ) : (
        <ChequeCalendarClient
          tenantId={tenantId}
          cheques={r.data}
          fromDate={fromStr}
          toDate={toStr}
        />
      )}
    </TenantModulePageContainer>
  );
}
