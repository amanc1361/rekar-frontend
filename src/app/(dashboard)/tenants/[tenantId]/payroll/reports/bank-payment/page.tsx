import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listPeriodsAction, reportBankPaymentAction, getPeriodAction } from '@/features/payroll/actions';
import { Alert, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { BankPickerWithExport } from './BankPickerWithExport';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ period_id?: string; format?: string }>;
};

export const metadata = { title: 'فایل پرداخت بانکی' };

const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

export default async function BankPaymentReportPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const sp = await searchParams;

  const periodsR = await listPeriodsAction(tenantId, { per_page: 50 });
  const periods = periodsR.status === 'success' ? periodsR.data.data : [];

  const periodId = sp.period_id ?? periods[0]?.id ?? '';
  const format = sp.format ?? 'generic';

  if (!periodId) {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-2xl font-bold mt-1 mb-6">فایل پرداخت بانکی</h1>
        <Card>
          <CardContent className="p-10 text-center text-sm text-[var(--text-tertiary)]">
            ابتدا یک دوره حقوقی ایجاد و محاسبه کنید
          </CardContent>
        </Card>
      </TenantModulePageContainer>
    );
  }

  const [reportR, periodR] = await Promise.all([
    reportBankPaymentAction(tenantId, periodId),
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

  const totalNet = rows.reduce((s, r) => s + Number(r.net_payable), 0);

  // پرسنل بدون شبا
  const withoutSheba = rows.filter((r) => !r.bank_sheba).length;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">فایل پرداخت بانکی</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            دوره {monthName} {toFa(period.year_jalali)} — {toFa(rows.length)} پرسنل قابل پرداخت
          </p>
        </div>
        <BankPickerWithExport
          tenantId={tenantId}
          periods={periods}
          selectedId={periodId}
          selectedFormat={format}
        />
      </div>

      {period.status !== 'finalized' && (
        <Alert variant="warning" className="mb-4">
          فقط دوره‌های دائم‌شده (finalized) فیش‌هایشان در فایل پرداخت ظاهر می‌شوند. این دوره هنوز دائم نشده است.
        </Alert>
      )}

      {withoutSheba > 0 && (
        <Alert variant="warning" className="mb-4">
          ⚠️ {toFa(withoutSheba)} پرسنل بدون شماره شبا — برای پرداخت بانکی باید شبا آن‌ها تکمیل شود.
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">تعداد ردیف</p><p className="text-lg font-bold tabular-nums mt-1">{toFa(rows.length)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">پرسنل بدون شبا</p><p className="text-lg font-bold tabular-nums mt-1">{toFa(withoutSheba)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">مجموع پرداخت</p><p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-primary)]">{formatNumber(totalNet)}</p></CardContent></Card>
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-[var(--text-tertiary)]">
            فیش دائم‌شده‌ای برای پرداخت وجود ندارد
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-3 py-3">ردیف</th>
                <th className="text-right font-medium px-3 py-3">پرسنل</th>
                <th className="text-right font-medium px-3 py-3">کد ملی</th>
                <th className="text-right font-medium px-3 py-3">شماره شبا</th>
                <th className="text-right font-medium px-3 py-3">شماره حساب</th>
                <th className="text-end font-medium px-3 py-3">مبلغ (ریال)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, idx) => (
                <tr key={r.employee_id} className={`border-t border-[var(--border-secondary)] ${!r.bank_sheba ? 'bg-[var(--brand-warning)]/5' : ''}`}>
                  <td className="px-3 py-2.5 tabular-nums">{toFa(idx + 1)}</td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium">{r.employee_name}</div>
                    <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{r.personnel_code}</div>
                  </td>
                  <td dir="ltr" className="px-3 py-2.5 font-mono text-xs tabular-nums">{toFa(r.national_id)}</td>
                  <td dir="ltr" className="px-3 py-2.5 font-mono text-xs tabular-nums">
                    {r.bank_sheba ? toFa(r.bank_sheba) : <span className="text-[var(--brand-danger)]">— ندارد</span>}
                  </td>
                  <td dir="ltr" className="px-3 py-2.5 font-mono text-xs tabular-nums">{r.bank_account_no ? toFa(r.bank_account_no) : '—'}</td>
                  <td className="px-3 py-2.5 text-end tabular-nums font-bold">{formatNumber(r.net_payable)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-bold">
                <td className="px-3 py-3" colSpan={5}>جمع کل پرداخت</td>
                <td className="px-3 py-3 text-end tabular-nums text-[var(--brand-primary)]">{formatNumber(totalNet)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
