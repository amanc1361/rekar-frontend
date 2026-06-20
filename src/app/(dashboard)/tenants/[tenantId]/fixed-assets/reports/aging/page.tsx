import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { reportAssetAgingAction } from '@/features/fixedassets/actions';
import { Alert, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { formatNumber, toFa } from '@/lib/utils';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'تحلیل سنی دارایی‌ها' };

const BUCKET_LABEL: Record<string, string> = {
  '0-1':  'تازه (کمتر از ۱ سال)',
  '1-3':  '۱ تا ۳ سال',
  '3-5':  '۳ تا ۵ سال',
  '5-10': '۵ تا ۱۰ سال',
  '10+':  'بیش از ۱۰ سال',
};

export default async function AgingPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await reportAssetAgingAction(tenantId);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const buckets = result.data;
  const totals = buckets.reduce(
    (acc, b) => ({
      count: acc.count + b.asset_count,
      cost:  acc.cost + Number(b.total_cost),
      dep:   acc.dep + Number(b.total_acc_dep),
      book:  acc.book + Number(b.total_book_value),
    }),
    { count: 0, cost: 0, dep: 0, book: 0 },
  );

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="flex items-start justify-between mt-1 mb-6 gap-3">
        <div>
          <h1 className="text-2xl font-bold mb-1">تحلیل سنی دارایی‌ها</h1>
          <p className="text-sm text-[var(--text-tertiary)]">
            گروه‌بندی دارایی‌های فعال بر اساس سن از تاریخ بهره‌برداری
          </p>
        </div>
        <PrintButton filename="asset-aging" />
      </div>

      {buckets.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-[var(--text-tertiary)]">
            دارایی فعالی برای تحلیل وجود ندارد
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">سن دارایی</th>
                <th className="text-center font-medium px-4 py-3">تعداد</th>
                <th className="text-end font-medium px-4 py-3">جمع بها</th>
                <th className="text-end font-medium px-4 py-3">جمع استهلاک</th>
                <th className="text-end font-medium px-4 py-3">جمع ارزش دفتری</th>
                <th className="text-end font-medium px-4 py-3">٪ استهلاک</th>
              </tr>
            </thead>
            <tbody>
              {buckets.map((b) => {
                const cost = Number(b.total_cost);
                const dep = Number(b.total_acc_dep);
                const depPct = cost > 0 ? Math.round((dep / cost) * 100) : 0;
                return (
                  <tr key={b.bucket_label} className="border-t border-[var(--border-secondary)]">
                    <td className="px-4 py-3 font-medium">{BUCKET_LABEL[b.bucket_label] ?? b.bucket_label}</td>
                    <td className="px-4 py-3 text-center tabular-nums">{toFa(b.asset_count)}</td>
                    <td className="px-4 py-3 text-end tabular-nums">{formatNumber(b.total_cost)}</td>
                    <td className="px-4 py-3 text-end tabular-nums text-[var(--brand-danger)]">{formatNumber(b.total_acc_dep)}</td>
                    <td className="px-4 py-3 text-end tabular-nums font-bold">{formatNumber(b.total_book_value)}</td>
                    <td className="px-4 py-3 text-end">
                      <div className="flex items-center justify-end gap-2">
                        <div className="w-16 bg-[var(--bg-secondary)] rounded-full h-1.5 overflow-hidden">
                          <div className="h-full bg-[var(--brand-primary)]" style={{ width: `${depPct}%` }} />
                        </div>
                        <span className="tabular-nums text-xs w-10">{toFa(depPct)}٪</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-bold">
                <td className="px-4 py-3">جمع کل</td>
                <td className="px-4 py-3 text-center tabular-nums">{toFa(totals.count)}</td>
                <td className="px-4 py-3 text-end tabular-nums">{formatNumber(totals.cost)}</td>
                <td className="px-4 py-3 text-end tabular-nums">{formatNumber(totals.dep)}</td>
                <td className="px-4 py-3 text-end tabular-nums text-[var(--brand-primary)]">{formatNumber(totals.book)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
