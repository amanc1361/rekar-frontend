import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert, Card, CardContent } from '@/components/ui';
import { getRunAction } from '@/features/fixedassets/actions';
import { LinesTable } from '@/features/fixedassets/components/Depreciation';
import { money } from '@/features/fixedassets/components/format';
import { formatDate, toFa } from '@/lib/utils';

export const metadata = { title: 'اجرای استهلاک' };

export default async function Page({ params }: { params: Promise<{ tenantId: string; id: string }> }) {
  const { tenantId, id } = await params;
  const r = await getRunAction(tenantId, id);
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : (
        <>
          <h1 className="mb-1 mt-1 text-2xl font-bold">اجرای استهلاک {r.data.run.run_no}</h1>
          <p className="mb-5 text-sm text-[var(--text-tertiary)]">
            {formatDate(r.data.run.period_from)} تا {formatDate(r.data.run.period_to)} • {toFa(r.data.run.asset_count)} دارایی • {money(r.data.run.total_amount)} ریال
            {r.data.run.status === 'cancelled' ? ' • ابطال‌شده' : ''}
          </p>
          <Card><CardContent className="p-5"><LinesTable lines={r.data.lines} /></CardContent></Card>
        </>
      )}
    </TenantModulePageContainer>
  );
}
