import Link from 'next/link';
import { Receipt } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listSlipsAction } from '@/features/payroll/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import type { PayrollSlipStatus } from '@/features/payroll/types';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'فیش‌های حقوقی' };

const STATUS: Record<PayrollSlipStatus, { label: string; variant: 'default' | 'info' | 'success' | 'danger' }> = {
  draft:     { label: 'پیش‌نویس',   variant: 'default' },
  finalized: { label: 'دائم‌شده',   variant: 'info' },
  paid:      { label: 'پرداخت‌شده', variant: 'success' },
  cancelled: { label: 'لغو شده',    variant: 'danger' },
};

export default async function SlipsListPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listSlipsAction(tenantId, { per_page: 100 });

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
      <h1 className="text-2xl font-bold mt-1 mb-1">فیش‌های حقوقی</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        مشاهده همه فیش‌ها از همه دوره‌ها — برای فیش جدید، از داخل دوره استفاده کنید
      </p>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <Receipt size={28} className="mx-auto text-[var(--text-tertiary)]" />
            <p className="mt-3 text-sm text-[var(--text-tertiary)]">هنوز فیشی صادر نشده است</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">شماره فیش</th>
                <th className="text-right font-medium px-4 py-3">دوره</th>
                <th className="text-right font-medium px-4 py-3">پرسنل</th>
                <th className="text-end font-medium px-4 py-3">دریافتی</th>
                <th className="text-end font-medium px-4 py-3">کسورات</th>
                <th className="text-end font-medium px-4 py-3">خالص</th>
                <th className="text-center font-medium px-4 py-3">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    <Link
                      href={`/tenants/${tenantId}/payroll/slips/${s.id}`}
                      className="text-[var(--brand-primary)] hover:underline"
                    >
                      {s.slip_no}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                    <Link
                      href={`/tenants/${tenantId}/payroll/periods/${s.period_id}`}
                      className="hover:underline"
                    >
                      {s.period_no}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium">{s.employee_name}</div>
                    <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{s.employee_personnel_code}</div>
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums">{formatNumber(s.total_earnings)}</td>
                  <td className="px-4 py-3 text-end tabular-nums text-[var(--brand-danger)]">{formatNumber(s.total_deductions)}</td>
                  <td className="px-4 py-3 text-end tabular-nums font-bold">{formatNumber(s.net_payable)}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={STATUS[s.status].variant} size="sm">{STATUS[s.status].label}</Badge>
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
