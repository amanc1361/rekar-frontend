import Link from 'next/link';
import { ArrowRight, FileText, Printer, User } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getSlipAction } from '@/features/payroll/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import { SlipDetailClient } from './SlipDetailClient';
import type { PayrollSlipStatus, PayrollPaymentMethod } from '@/features/payroll/types';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'فیش حقوقی' };

const STATUS: Record<PayrollSlipStatus, { label: string; variant: 'default' | 'info' | 'success' | 'danger' }> = {
  draft:     { label: 'پیش‌نویس',   variant: 'default' },
  finalized: { label: 'دائم‌شده',   variant: 'info' },
  paid:      { label: 'پرداخت‌شده', variant: 'success' },
  cancelled: { label: 'لغو شده',    variant: 'danger' },
};

const PAYMENT_LABEL: Record<PayrollPaymentMethod, string> = {
  bank_transfer: 'حواله بانکی',
  cash:          'نقدی',
  cheque:        'چک',
};

const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

export default async function SlipDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const result = await getSlipAction(tenantId, id);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const s = result.data;
  const monthName = JALALI_MONTHS[s.period_month_jalali - 1];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <FileText size={20} className="text-[var(--text-tertiary)]" />
            <h1 className="text-2xl font-bold tabular-nums">{s.slip_no}</h1>
            <Badge variant={STATUS[s.status].variant} size="sm">{STATUS[s.status].label}</Badge>
          </div>
          <p className="text-sm text-[var(--text-tertiary)] mt-1 flex items-center gap-1 flex-wrap">
            <User size={12} />
            <Link href={`/tenants/${tenantId}/payroll/employees/${s.employee_id}`} className="font-medium hover:underline">
              {s.employee_name}
            </Link>
            <span>•</span>
            <span className="tabular-nums">{s.employee_personnel_code}</span>
            <span>•</span>
            <span>دوره {monthName} {toFa(s.period_year_jalali)}</span>
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Link href={`/tenants/${tenantId}/payroll/slips/${s.id}/print`} target="_blank">
            <Button variant="outline" iconStart={<Printer size={13} />}>چاپ فیش</Button>
          </Link>
          <SlipDetailClient tenantId={tenantId} slip={s} />
        </div>
      </div>

      {s.status === 'paid' && (
        <Alert variant="success" className="mb-4">
          <strong>پرداخت شده:</strong> {s.payment_date ? formatDate(s.payment_date) : ''}
          {s.payment_method && <> • روش: {PAYMENT_LABEL[s.payment_method]}</>}
          {s.payment_ref && <> • مرجع: <span className="tabular-nums">{toFa(s.payment_ref)}</span></>}
        </Alert>
      )}

      {/* جدول فیش - سبک سپیدار */}
      <Card>
        <CardContent className="p-0">
          {/* روزها */}
          <div className="p-4 border-b border-[var(--border-secondary)] grid grid-cols-3 md:grid-cols-5 gap-2">
            <DayStat label="روزهای کار" value={s.working_days} />
            <DayStat label="استحقاقی" value={s.vacation_days} />
            <DayStat label="استعلاجی" value={s.sick_days} />
            <DayStat label="بدون حقوق" value={s.unpaid_leave_days} />
            <DayStat label="اضافه‌کار (ساعت)" value={s.overtime_hours} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[var(--border-secondary)]">
            {/* دریافتی‌ها */}
            <div className="p-5">
              <h3 className="text-xs font-semibold text-[var(--text-tertiary)] mb-3 uppercase tracking-wide">دریافتی‌ها</h3>
              <dl className="space-y-1.5 text-sm">
                <Line label="حقوق پایه" value={s.base_salary_actual} />
                <Line label="حق مسکن" value={s.housing_allowance} />
                <Line label="بن خواروبار" value={s.food_allowance} />
                <Line label="حق اولاد" value={s.child_allowance} />
                <Line label="ایاب و ذهاب" value={s.transportation_allowance} />
                <Line label="اضافه‌کاری" value={s.overtime_amount} />
                <Line label="پاداش" value={s.bonus} />
              </dl>
              <div className="mt-3 pt-2 border-t-2 border-[var(--border-primary)] flex justify-between items-baseline">
                <span className="font-semibold text-sm">جمع دریافتی</span>
                <span className="font-bold tabular-nums">{formatNumber(s.total_earnings)}</span>
              </div>
            </div>

            {/* کسورات */}
            <div className="p-5 bg-[var(--bg-secondary)]/30">
              <h3 className="text-xs font-semibold text-[var(--text-tertiary)] mb-3 uppercase tracking-wide">کسورات</h3>
              <dl className="space-y-1.5 text-sm">
                <Line label="بیمه (سهم کارمند ۷٪)" value={s.insurance_employee_share} negative />
                <Line label="مالیات بر حقوق" value={s.tax} negative />
                <Line label="قسط وام" value={s.loan_deduction} negative />
                <Line label="مساعده" value={s.advance_deduction} negative />
                {s.other_deductions.map((d, i) => (
                  <Line key={i} label={d.title || 'کسر متفرقه'} value={d.amount} negative />
                ))}
              </dl>
              <div className="mt-3 pt-2 border-t-2 border-[var(--border-primary)] flex justify-between items-baseline">
                <span className="font-semibold text-sm">جمع کسورات</span>
                <span className="font-bold tabular-nums text-[var(--brand-danger)]">{formatNumber(s.total_deductions)}</span>
              </div>
            </div>
          </div>

          {/* خالص */}
          <div className="p-5 bg-[var(--brand-primary)]/5 border-y border-[var(--brand-primary)]/20">
            <div className="flex items-center justify-between">
              <span className="font-bold text-base">خالص پرداختی</span>
              <span className="font-bold text-xl tabular-nums text-[var(--brand-primary)]">
                {formatNumber(s.net_payable)}
              </span>
            </div>
            <p className="text-xs text-[var(--text-tertiary)] mt-1 text-end">ریال</p>
          </div>

          {/* اطلاعات تکمیلی برای حسابداری */}
          <div className="p-4 grid grid-cols-2 md:grid-cols-3 gap-2 text-xs text-[var(--text-tertiary)]">
            <InfoRow label="سهم بیمه کارفرما (۲۰٪)" value={s.insurance_employer_share} />
            <InfoRow label="بیمه بیکاری (۳٪)" value={s.unemployment_insurance} />
            <InfoRow label="حکم مرجع" value={s.contract_no} mono />
          </div>
        </CardContent>
      </Card>

      {s.notes && (
        <Card className="mt-4">
          <CardContent className="p-5">
            <h3 className="font-semibold mb-2">یادداشت</h3>
            <p className="text-sm">{s.notes}</p>
          </CardContent>
        </Card>
      )}

      <div className="mt-6">
        <Link
          href={`/tenants/${tenantId}/payroll/periods/${s.period_id}`}
          className="inline-flex items-center gap-1 text-sm text-[var(--brand-primary)] hover:underline"
        >
          <ArrowRight size={14} />
          بازگشت به دوره {s.period_no}
        </Link>
      </div>
    </TenantModulePageContainer>
  );
}

function DayStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <p className="text-xs text-[var(--text-tertiary)]">{label}</p>
      <p className="font-semibold tabular-nums mt-0.5">{toFa(value)}</p>
    </div>
  );
}

function Line({ label, value, negative = false }: { label: string; value: string; negative?: boolean }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-[var(--text-tertiary)]">{label}</dt>
      <dd className={`tabular-nums ${negative ? 'text-[var(--brand-danger)]' : ''}`}>
        {formatNumber(value)}
      </dd>
    </div>
  );
}

function InfoRow({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-baseline justify-between border-b border-[var(--border-secondary)] pb-1 last:border-0">
      <span>{label}</span>
      <span className={`tabular-nums ${mono ? 'font-mono' : ''}`}>
        {mono ? value : formatNumber(value)}
      </span>
    </div>
  );
}
