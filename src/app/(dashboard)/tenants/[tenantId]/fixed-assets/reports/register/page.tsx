import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { reportAssetRegisterAction } from '@/features/fixedassets/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { formatNumber, formatDate } from '@/lib/utils';
import type { AssetStatus, DepreciationMethod } from '@/features/fixedassets/types';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'دفتر دارایی‌ها' };

const STATUS_LABEL: Record<AssetStatus, { label: string; variant: 'success' | 'warning' | 'danger' | 'default' }> = {
  active:       { label: 'فعال',          variant: 'success' },
  under_repair: { label: 'در حال تعمیر',   variant: 'warning' },
  idle:         { label: 'متوقف',          variant: 'default' },
  disposed:     { label: 'واگذار شده',     variant: 'danger' },
  written_off:  { label: 'معدوم شده',      variant: 'danger' },
};

const METHOD_LABEL: Record<DepreciationMethod, string> = {
  straight_line:        'خطی',
  declining:            'نزولی',
  units_of_production:  'واحد تولید',
};

export default async function AssetRegisterPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await reportAssetRegisterAction(tenantId);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const rows = result.data;
  const totals = rows.reduce(
    (acc, r) => ({
      cost: acc.cost + Number(r.acquisition_cost),
      accDep: acc.accDep + Number(r.accumulated_depreciation),
      book: acc.book + Number(r.book_value),
    }),
    { cost: 0, accDep: 0, book: 0 },
  );

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="flex items-start justify-between mt-1 mb-6 gap-3">
        <div>
          <h1 className="text-2xl font-bold mb-1">دفتر دارایی‌ها (Register)</h1>
          <p className="text-sm text-[var(--text-tertiary)]">
            لیست کامل تمام دارایی‌ها با وضعیت مالی فعلی — مناسب برای حسابرسی
          </p>
        </div>
        <PrintButton filename="asset-register" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-5">
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">تعداد دارایی</p><p className="text-lg font-bold tabular-nums mt-1">{rows.length}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">جمع بهای تمام‌شده</p><p className="text-lg font-bold tabular-nums mt-1">{formatNumber(totals.cost)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">جمع استهلاک</p><p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-danger)]">{formatNumber(totals.accDep)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">جمع ارزش دفتری</p><p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-primary)]">{formatNumber(totals.book)}</p></CardContent></Card>
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-[var(--text-tertiary)]">
            دارایی ثبت نشده است
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-3 py-3">شماره</th>
                <th className="text-right font-medium px-3 py-3">نام</th>
                <th className="text-right font-medium px-3 py-3">گروه</th>
                <th className="text-right font-medium px-3 py-3">بهره‌برداری</th>
                <th className="text-center font-medium px-3 py-3">روش</th>
                <th className="text-end font-medium px-3 py-3">بها</th>
                <th className="text-end font-medium px-3 py-3">استهلاک انباشته</th>
                <th className="text-end font-medium px-3 py-3">ارزش دفتری</th>
                <th className="text-center font-medium px-3 py-3">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.asset_id} className="border-t border-[var(--border-secondary)]">
                  <td className="px-3 py-2.5 font-mono text-xs tabular-nums">{r.asset_no}</td>
                  <td className="px-3 py-2.5 font-medium">{r.name}</td>
                  <td className="px-3 py-2.5 text-[var(--text-tertiary)]">{r.category_name}</td>
                  <td className="px-3 py-2.5 text-[var(--text-tertiary)]">{formatDate(r.in_service_date)}</td>
                  <td className="px-3 py-2.5 text-center text-xs">{METHOD_LABEL[r.depreciation_method]}</td>
                  <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(r.acquisition_cost)}</td>
                  <td className="px-3 py-2.5 text-end tabular-nums text-[var(--brand-danger)]">{formatNumber(r.accumulated_depreciation)}</td>
                  <td className="px-3 py-2.5 text-end tabular-nums font-bold">{formatNumber(r.book_value)}</td>
                  <td className="px-3 py-2.5 text-center">
                    <Badge variant={STATUS_LABEL[r.status].variant} size="sm">{STATUS_LABEL[r.status].label}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-bold">
                <td className="px-3 py-3" colSpan={5}>جمع کل</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(totals.cost)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(totals.accDep)}</td>
                <td className="px-3 py-3 text-end tabular-nums text-[var(--brand-primary)]">{formatNumber(totals.book)}</td>
                <td></td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
