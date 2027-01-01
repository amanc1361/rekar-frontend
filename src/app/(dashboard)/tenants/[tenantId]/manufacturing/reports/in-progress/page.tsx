import Link from 'next/link';
import { Activity } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { reportInProgressAction } from '@/features/manufacturing/actions';
import { Alert, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import { InProgressExport } from './InProgressExport';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'سفارش‌های در جریان' };

export default async function Page({ params }: Props) {
  const { tenantId } = await params;
  const result = await reportInProgressAction(tenantId);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const rows = result.data;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="flex items-start justify-between mt-1 mb-6">
        <div>
          <h1 className="text-2xl font-bold">سفارش‌های در جریان</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            وضعیت پیشرفت سفارش‌های در حال تولید
          </p>
        </div>
        {rows.length > 0 && <InProgressExport rows={rows} tenantId={tenantId} />}
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <Activity size={28} className="mx-auto text-[var(--text-tertiary)]" />
            <p className="mt-3 text-sm text-[var(--text-tertiary)]">
              در حال حاضر سفارش در جریانی وجود ندارد
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                <tr>
                  <th className="text-right font-medium px-4 py-2">شماره</th>
                  <th className="text-right font-medium px-4 py-2">محصول</th>
                  <th className="text-end font-medium px-4 py-2">برنامه‌ریزی</th>
                  <th className="text-end font-medium px-4 py-2">تولیدشده</th>
                  <th className="text-center font-medium px-4 py-2">پیشرفت</th>
                  <th className="text-right font-medium px-4 py-2">شروع برنامه</th>
                  <th className="text-end font-medium px-4 py-2">روزهای فعال</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const pct = Number(r.progress_pct);
                  return (
                    <tr key={r.order_id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        <Link
                          href={`/tenants/${tenantId}/manufacturing/orders/${r.order_id}`}
                          className="text-[var(--brand-primary)] hover:underline"
                        >
                          {r.order_no}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium">{r.product_name}</div>
                        <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{r.product_code}</div>
                      </td>
                      <td className="px-4 py-3 text-end tabular-nums">{formatNumber(r.planned_qty)}</td>
                      <td className="px-4 py-3 text-end tabular-nums">{formatNumber(r.produced_qty)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 rounded-full bg-[var(--bg-secondary)] overflow-hidden">
                            <div
                              className="h-full bg-[var(--brand-primary)]"
                              style={{ width: `${Math.min(pct, 100)}%` }}
                            />
                          </div>
                          <span className="text-xs tabular-nums w-12 text-end">{toFa(r.progress_pct)}٪</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-[var(--text-tertiary)]">
                        {r.planned_start ? formatDate(r.planned_start) : '—'}
                      </td>
                      <td className="px-4 py-3 text-end tabular-nums">
                        {toFa(r.days_in_progress)} روز
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </TenantModulePageContainer>
  );
}
