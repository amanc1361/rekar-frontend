import Link from 'next/link';
import { ClipboardList, Calendar } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listPeriodsAction } from '@/features/payroll/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { PeriodCreator } from './PeriodCreator';
import type { PayrollPeriodStatus } from '@/features/payroll/types';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'دوره‌های حقوقی' };

const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

const STATUS_LABEL: Record<PayrollPeriodStatus, { label: string; variant: 'default' | 'info' | 'success' | 'warning' }> = {
  open:       { label: 'باز',          variant: 'default' },
  calculated: { label: 'محاسبه‌شده',     variant: 'info' },
  finalized:  { label: 'قطعی‌شده',      variant: 'success' },
};

export default async function PeriodsListPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listPeriodsAction(tenantId, { per_page: 50 });

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const items = result.data.data ?? [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <h1 className="text-2xl font-bold">دوره‌های حقوقی</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            مدیریت دوره ماهانه — محاسبه دسته‌جمعی، ویرایش فیش‌ها، قطعی‌سازی
          </p>
        </div>
        <PeriodCreator tenantId={tenantId} />
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <ClipboardList size={22} className="text-[var(--text-tertiary)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold">هنوز دوره‌ای ایجاد نشده</h3>
            <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
              برای محاسبه فیش‌های حقوقی، ابتدا دوره ماهانه (مثلاً «آبان ۱۴۰۴») را ایجاد کنید.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">دوره</th>
                <th className="text-right font-medium px-4 py-3">سال/ماه</th>
                <th className="text-right font-medium px-4 py-3">تعداد فیش</th>
                <th className="text-end font-medium px-4 py-3">جمع خالص پرداختی</th>
                <th className="text-center font-medium px-4 py-3">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {items.map((p) => (
                <tr key={p.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                  <td className="px-4 py-3">
                    <Link
                      href={`/tenants/${tenantId}/payroll/periods/${p.id}`}
                      className="font-mono text-xs tabular-nums text-[var(--brand-primary)] hover:underline"
                    >
                      {p.period_no}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 text-[var(--text-secondary)]">
                      <Calendar size={12} className="text-[var(--text-tertiary)]" />
                      <span>{JALALI_MONTHS[p.month_jalali - 1]} {toFa(p.year_jalali)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 tabular-nums">{toFa(p.slip_count)}</td>
                  <td className="px-4 py-3 text-end tabular-nums">{formatNumber(p.total_net_payable)}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={STATUS_LABEL[p.status].variant} size="sm">{STATUS_LABEL[p.status].label}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
