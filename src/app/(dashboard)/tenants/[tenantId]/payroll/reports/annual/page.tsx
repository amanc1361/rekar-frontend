import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { reportAnnualSummaryAction } from '@/features/payroll/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { formatNumber, toFa } from '@/lib/utils';
import { YearSwitcher } from './YearSwitcher';
import type { PayrollPeriodStatus } from '@/features/payroll/types';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ year?: string }>;
};

export const metadata = { title: 'خلاصه سالانه حقوق' };

const PERIOD_STATUS: Record<string, { label: string; variant: 'default' | 'info' | 'success' }> = {
  '':           { label: 'بدون دوره',  variant: 'default' },
  open:         { label: 'باز',        variant: 'default' },
  calculated:   { label: 'محاسبه‌شده',  variant: 'info' },
  finalized:    { label: 'قطعی‌شده',   variant: 'success' },
};

export default async function AnnualSummaryPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;
  const year = parseInt(sp.year ?? '1404') || 1404;

  const result = await reportAnnualSummaryAction(tenantId, year);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const rows = result.data.data;

  // جمع کل سال
  const totals = rows.reduce(
    (acc, r) => ({
      slips:    acc.slips + r.slip_count,
      earn:     acc.earn + Number(r.total_earnings),
      empIns:   acc.empIns + Number(r.total_insurance_employee),
      emprIns:  acc.emprIns + Number(r.total_insurance_employer),
      unemp:    acc.unemp + Number(r.total_unemployment),
      tax:      acc.tax + Number(r.total_tax),
      net:      acc.net + Number(r.total_net_payable),
    }),
    { slips: 0, earn: 0, empIns: 0, emprIns: 0, unemp: 0, tax: 0, net: 0 },
  );

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <h1 className="text-2xl font-bold">خلاصه سالانه — {toFa(year)}</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            جمع ماه‌به‌ماه دریافتی، کسورات و خالص پرداختی
          </p>
        </div>
        <div className="flex items-center gap-2" data-no-print>
          <YearSwitcher tenantId={tenantId} year={year} />
          <PrintButton filename={`payroll-annual-${year}`} />
        </div>
      </div>

      {/* ۴ آمار کلی */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">جمع دریافتی سال</p>
            <p className="text-lg font-bold tabular-nums mt-1">{formatNumber(totals.earn)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">جمع مالیات</p>
            <p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-danger)]">{formatNumber(totals.tax)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">جمع بیمه (کل سهم‌ها)</p>
            <p className="text-lg font-bold tabular-nums mt-1">
              {formatNumber(totals.empIns + totals.emprIns + totals.unemp)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">خالص پرداختی سال</p>
            <p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-primary)]">{formatNumber(totals.net)}</p>
          </CardContent>
        </Card>
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-[var(--text-tertiary)]">
            هنوز دوره‌ای برای سال {toFa(year)} ایجاد نشده است
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-3 py-3">ماه</th>
                <th className="text-center font-medium px-3 py-3">وضعیت دوره</th>
                <th className="text-center font-medium px-3 py-3">تعداد فیش</th>
                <th className="text-end font-medium px-3 py-3">جمع دریافتی</th>
                <th className="text-end font-medium px-3 py-3">سهم بیمه کارمند</th>
                <th className="text-end font-medium px-3 py-3">سهم بیمه کارفرما</th>
                <th className="text-end font-medium px-3 py-3">بیمه بیکاری</th>
                <th className="text-end font-medium px-3 py-3">مالیات</th>
                <th className="text-end font-medium px-3 py-3">خالص پرداختی</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.month} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                  <td className="px-3 py-3 font-medium">
                    {r.month_name} <span className="text-[var(--text-tertiary)] text-xs tabular-nums">({toFa(r.month)})</span>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <Badge variant={PERIOD_STATUS[r.period_status].variant} size="sm">
                      {PERIOD_STATUS[r.period_status].label}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums">{toFa(r.slip_count)}</td>
                  <td className="px-3 py-3 text-end tabular-nums">{formatNumber(r.total_earnings)}</td>
                  <td className="px-3 py-3 text-end tabular-nums">{formatNumber(r.total_insurance_employee)}</td>
                  <td className="px-3 py-3 text-end tabular-nums">{formatNumber(r.total_insurance_employer)}</td>
                  <td className="px-3 py-3 text-end tabular-nums">{formatNumber(r.total_unemployment)}</td>
                  <td className="px-3 py-3 text-end tabular-nums">{formatNumber(r.total_tax)}</td>
                  <td className="px-3 py-3 text-end tabular-nums font-bold">{formatNumber(r.total_net_payable)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-bold">
                <td className="px-3 py-3" colSpan={2}>جمع سال</td>
                <td className="px-3 py-3 text-center tabular-nums">{toFa(totals.slips)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(totals.earn)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(totals.empIns)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(totals.emprIns)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(totals.unemp)}</td>
                <td className="px-3 py-3 text-end tabular-nums">{formatNumber(totals.tax)}</td>
                <td className="px-3 py-3 text-end tabular-nums text-[var(--brand-primary)]">{formatNumber(totals.net)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
