import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listPeriodsAction, reportInsuranceAction, getPeriodAction } from '@/features/payroll/actions';
import { Alert, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { PeriodPickerWithExport } from '../_components/PeriodPickerWithExport';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ period_id?: string }>;
};

export const metadata = { title: 'لیست بیمه ماهانه' };

const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

export default async function InsuranceReportPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  // لیست دوره‌ها (calculated + finalized — هرچه پشتیبانی شود)
  const periodsR = await listPeriodsAction(tenantId, { per_page: 50 });
  const periods = periodsR.status === 'success' ? periodsR.data.data : [];

  const periodId = sp.period_id ?? periods[0]?.id ?? '';

  if (!periodId) {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-2xl font-bold mt-1 mb-6">لیست بیمه ماهانه</h1>
        <Card>
          <CardContent className="p-10 text-center text-sm text-[var(--text-tertiary)]">
            ابتدا یک دوره حقوقی ایجاد و محاسبه کنید
          </CardContent>
        </Card>
      </TenantModulePageContainer>
    );
  }

  const [reportR, periodR] = await Promise.all([
    reportInsuranceAction(tenantId, periodId),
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
      emp:  a.emp + Number(r.employee_share),
      empr: a.empr + Number(r.employer_share),
      unemp: a.unemp + Number(r.unemployment_insurance),
      total: a.total + Number(r.total_due),
    }),
    { earn: 0, emp: 0, empr: 0, unemp: 0, total: 0 },
  );

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">لیست بیمه ماهانه</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            دوره {monthName} {toFa(period.year_jalali)} — {toFa(rows.length)} پرسنل
          </p>
        </div>
        <PeriodPickerWithExport
          tenantId={tenantId}
          periods={periods}
          selectedId={periodId}
          exportSuffix="insurance.csv"
          exportLabel="خروجی CSV (DSK)"
        />
      </div>

      {/* جمع‌بست */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">جمع دستمزد</p><p className="text-base font-bold tabular-nums mt-1">{formatNumber(totals.earn)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">سهم کارمند (۷٪)</p><p className="text-base font-bold tabular-nums mt-1">{formatNumber(totals.emp)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">سهم کارفرما (۲۰٪)</p><p className="text-base font-bold tabular-nums mt-1">{formatNumber(totals.empr)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">بیمه بیکاری (۳٪)</p><p className="text-base font-bold tabular-nums mt-1">{formatNumber(totals.unemp)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">جمع بیمه</p><p className="text-base font-bold tabular-nums mt-1 text-[var(--brand-primary)]">{formatNumber(totals.total)}</p></CardContent></Card>
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-[var(--text-tertiary)]">
            در این دوره فیش بیمه‌شده وجود ندارد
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
                <th className="text-right font-medium px-3 py-3">شماره بیمه</th>
                <th className="text-center font-medium px-3 py-3">روزها</th>
                <th className="text-end font-medium px-3 py-3">دستمزد</th>
                <th className="text-end font-medium px-3 py-3">سهم کارمند</th>
                <th className="text-end font-medium px-3 py-3">سهم کارفرما</th>
                <th className="text-end font-medium px-3 py-3">بیکاری</th>
                <th className="text-end font-medium px-3 py-3">جمع</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={r.employee_id} className="border-t border-[var(--border-secondary)]">
                  <td className="px-3 py-2.5 tabular-nums">{toFa(idx + 1)}</td>
                  <td className="px-3 py-2.5 font-mono text-xs tabular-nums">{r.personnel_code}</td>
                  <td className="px-3 py-2.5 font-medium">{r.employee_name}</td>
                  <td dir="ltr" className="px-3 py-2.5 font-mono text-xs tabular-nums">{toFa(r.national_id)}</td>
                  <td dir="ltr" className="px-3 py-2.5 font-mono text-xs tabular-nums">{toFa(r.insurance_no)}</td>
                  <td className="px-3 py-2.5 text-center tabular-nums">{toFa(r.working_days)}</td>
                  <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(r.total_earnings)}</td>
                  <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(r.employee_share)}</td>
                  <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(r.employer_share)}</td>
                  <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(r.unemployment_insurance)}</td>
                  <td className="px-3 py-2.5 text-end tabular-nums font-bold">{formatNumber(r.total_due)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-bold">
                <td className="px-3 py-3" colSpan={6}>جمع</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(totals.earn)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(totals.emp)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(totals.empr)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(totals.unemp)}</td>
                <td className="px-3 py-3 text-end tabular-nums text-[var(--brand-primary)]">{formatNumber(totals.total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
