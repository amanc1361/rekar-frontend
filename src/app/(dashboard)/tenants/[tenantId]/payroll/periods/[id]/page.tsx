import Link from 'next/link';
import { ArrowRight, Calendar, ClipboardList, Users, DollarSign, TrendingDown } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getPeriodAction, listSlipsByPeriodAction } from '@/features/payroll/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import { PeriodActions } from './PeriodActions';
import type { PayrollPeriodStatus, PayrollSlipStatus } from '@/features/payroll/types';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'دوره حقوقی' };

const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

const PERIOD_STATUS: Record<PayrollPeriodStatus, { label: string; variant: 'default' | 'info' | 'success' }> = {
  open:       { label: 'باز',       variant: 'default' },
  calculated: { label: 'محاسبه‌شده', variant: 'info' },
  finalized:  { label: 'قطعی‌شده',  variant: 'success' },
};

const SLIP_STATUS: Record<PayrollSlipStatus, { label: string; variant: 'default' | 'info' | 'success' | 'danger' }> = {
  draft:     { label: 'پیش‌نویس',   variant: 'default' },
  finalized: { label: 'قطعی‌شده',   variant: 'info' },
  paid:      { label: 'پرداخت‌شده', variant: 'success' },
  cancelled: { label: 'لغو شده',    variant: 'danger' },
};

export default async function PeriodDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const [periodR, slipsR] = await Promise.all([
    getPeriodAction(tenantId, id),
    listSlipsByPeriodAction(tenantId, id),
  ]);

  if (periodR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{periodR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const p = periodR.data;
  const slips = slipsR.status === 'success' ? slipsR.data : [];
  const monthName = JALALI_MONTHS[p.month_jalali - 1];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <ClipboardList size={20} className="text-[var(--text-tertiary)]" />
            <h1 className="text-2xl font-bold">{monthName} {toFa(p.year_jalali)}</h1>
            <Badge variant={PERIOD_STATUS[p.status].variant} size="sm">{PERIOD_STATUS[p.status].label}</Badge>
          </div>
          <p className="text-sm text-[var(--text-tertiary)] mt-1 flex items-center gap-1 flex-wrap">
            <span className="font-mono tabular-nums">{p.period_no}</span>
            <span>•</span>
            <Calendar size={12} />
            <span>{formatDate(p.start_date)} تا {formatDate(p.end_date)}</span>
          </p>
        </div>
        <PeriodActions tenantId={tenantId} period={p} />
      </div>

      {/* آمار خلاصه */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <Users size={13} /> تعداد فیش
            </div>
            <p className="text-lg font-bold tabular-nums mt-1">{toFa(p.slip_count)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <DollarSign size={13} /> جمع دریافتی‌ها
            </div>
            <p className="text-lg font-bold tabular-nums mt-1">{formatNumber(p.total_earnings)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <TrendingDown size={13} /> جمع کسورات
            </div>
            <p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-danger)]">{formatNumber(p.total_deductions)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <DollarSign size={13} /> خالص پرداختی
            </div>
            <p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-primary)]">{formatNumber(p.total_net_payable)}</p>
          </CardContent>
        </Card>
      </div>

      {/* لیست فیش‌ها */}
      <Card>
        <CardContent className="p-0">
          <div className="p-5 border-b border-[var(--border-secondary)]">
            <h2 className="font-semibold">فیش‌های دوره</h2>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              {slips.length === 0
                ? 'هنوز فیشی محاسبه نشده — از دکمه «محاسبه دسته‌جمعی» بالا استفاده کنید'
                : `${toFa(slips.length)} فیش`}
            </p>
          </div>
          {slips.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                  <tr>
                    <th className="text-right font-medium px-4 py-3">شماره فیش</th>
                    <th className="text-right font-medium px-4 py-3">پرسنل</th>
                    <th className="text-right font-medium px-4 py-3">روزها</th>
                    <th className="text-end font-medium px-4 py-3">جمع دریافتی</th>
                    <th className="text-end font-medium px-4 py-3">جمع کسورات</th>
                    <th className="text-end font-medium px-4 py-3">خالص</th>
                    <th className="text-center font-medium px-4 py-3">وضعیت</th>
                  </tr>
                </thead>
                <tbody>
                  {slips.map((s) => (
                    <tr key={s.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                      <td className="px-4 py-3 font-mono text-xs tabular-nums">
                        <Link
                          href={`/tenants/${tenantId}/payroll/slips/${s.id}`}
                          className="text-[var(--brand-primary)] hover:underline"
                        >
                          {s.slip_no}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/tenants/${tenantId}/payroll/employees/${s.employee_id}`}
                          className="font-medium hover:underline"
                        >
                          {s.employee_name}
                        </Link>
                        <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{s.employee_personnel_code}</div>
                      </td>
                      <td className="px-4 py-3 tabular-nums text-[var(--text-tertiary)]">{toFa(s.working_days)}</td>
                      <td className="px-4 py-3 text-end tabular-nums">{formatNumber(s.total_earnings)}</td>
                      <td className="px-4 py-3 text-end tabular-nums text-[var(--brand-danger)]">{formatNumber(s.total_deductions)}</td>
                      <td className="px-4 py-3 text-end tabular-nums font-bold">{formatNumber(s.net_payable)}</td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant={SLIP_STATUS[s.status].variant} size="sm">{SLIP_STATUS[s.status].label}</Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {p.notes && (
        <Card className="mt-4">
          <CardContent className="p-5">
            <h3 className="font-semibold mb-2">یادداشت</h3>
            <p className="text-sm">{p.notes}</p>
          </CardContent>
        </Card>
      )}

      <div className="mt-6">
        <Link
          href={`/tenants/${tenantId}/payroll/periods`}
          className="inline-flex items-center gap-1 text-sm text-[var(--brand-primary)] hover:underline"
        >
          <ArrowRight size={14} />
          بازگشت به فهرست دوره‌ها
        </Link>
      </div>
    </TenantModulePageContainer>
  );
}
