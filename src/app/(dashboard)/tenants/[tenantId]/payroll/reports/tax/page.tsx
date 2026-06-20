import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listPeriodsAction, reportTaxAction, getPeriodAction } from '@/features/payroll/actions';
import { Alert, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { PeriodPickerWithExport } from '../_components/PeriodPickerWithExport';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ period_id?: string }>;
};

export const metadata = { title: 'لیست مالیات ماهانه' };

const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

export default async function TaxReportPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const periodsR = await listPeriodsAction(tenantId, { per_page: 50 });
  const periods = periodsR.status === 'success' ? periodsR.data.data : [];

  const periodId = sp.period_id ?? periods[0]?.id ?? '';

  if (!periodId) {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-2xl font-bold mt-1 mb-6">لیست مالیات ماهانه</h1>
        <Card>
          <CardContent className="p-10 text-center text-sm text-[var(--text-tertiary)]">
            ابتدا یک دوره حقوقی ایجاد و محاسبه کنید
          </CardContent>
        </Card>
      </TenantModulePageContainer>
    );
  }

  const [reportR, periodR] = await Promise.all([
    reportTaxAction(tenantId, periodId),
    getPeriodAction(tenantId, periodId),
  ]);

  if (reportR.status === 'error' || periodR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">
          {reportR.status === 'error' ? reportR.message : (periodR.status === 'error' ? periodR.message : '')}
        </Alert>
      </TenantModulePageContainer>
    );
  }

  const rows = reportR.data;
  const period = periodR.data;
  const monthName = JALALI_MONTHS[period.month_jalali - 1];

  const totals = rows.reduce(
    (a, r) => ({
      earn: a.earn + Number(r.total_earnings),
      taxable: a.taxable + Number(r.taxable_income),
      tax: a.tax + Number(r.tax),
    }),
    { earn: 0, taxable: 0, tax: 0 },
  );

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">لیست مالیات ماهانه</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            دوره {monthName} {toFa(period.year_jalali)} — {toFa(rows.length)} پرسنل مشمول مالیات
          </p>
        </div>
        <PeriodPickerWithExport
          tenantId={tenantId}
          periods={periods}
          selectedId={periodId}
          exportSuffix="tax.csv"
          exportLabel="خروجی CSV (فرم ۸۶)"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">جمع دستمزد</p><p className="text-base font-bold tabular-nums mt-1">{formatNumber(totals.earn)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">جمع درآمد مشمول</p><p className="text-base font-bold tabular-nums mt-1">{formatNumber(totals.taxable)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">جمع مالیات</p><p className="text-base font-bold tabular-nums mt-1 text-[var(--brand-danger)]">{formatNumber(totals.tax)}</p></CardContent></Card>
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-[var(--text-tertiary)]">
            در این دوره فیشی مشمول مالیات نیست
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-3 py-3">ردیف</th>
                <th className="text-right font-medium px-3 py-3">کد پرسنلی</th>
                <th className="text-right font-medium px-3 py-3">پرسنل</th>
                <th className="text-right font-medium px-3 py-3">کد ملی</th>
                <th className="text-center font-medium px-3 py-3">روزها</th>
                <th className="text-end font-medium px-3 py-3">جمع دستمزد</th>
                <th className="text-end font-medium px-3 py-3">درآمد مشمول</th>
                <th className="text-end font-medium px-3 py-3">مالیات</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={r.employee_id} className="border-t border-[var(--border-secondary)]">
                  <td className="px-3 py-2.5 tabular-nums">{toFa(idx + 1)}</td>
                  <td className="px-3 py-2.5 font-mono text-xs tabular-nums">{r.personnel_code}</td>
                  <td className="px-3 py-2.5 font-medium">{r.employee_name}</td>
                  <td dir="ltr" className="px-3 py-2.5 font-mono text-xs tabular-nums">{toFa(r.national_id)}</td>
                  <td className="px-3 py-2.5 text-center tabular-nums">{toFa(r.working_days)}</td>
                  <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(r.total_earnings)}</td>
                  <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(r.taxable_income)}</td>
                  <td className="px-3 py-2.5 text-end tabular-nums font-bold text-[var(--brand-danger)]">{formatNumber(r.tax)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-bold">
                <td className="px-3 py-3" colSpan={5}>جمع</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(totals.earn)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(totals.taxable)}</td>
                <td className="px-3 py-3 text-end tabular-nums text-[var(--brand-danger)]">{formatNumber(totals.tax)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
