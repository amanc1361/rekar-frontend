import Link from 'next/link';
import { Plus, Wallet } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listLoansAction } from '@/features/payroll/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import type { LoanType, LoanStatus } from '@/features/payroll/types';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'وام‌ها' };

const TYPE_LABEL: Record<LoanType, string> = {
  salary_advance: 'مساعده حقوق',
  personal:       'شخصی',
  emergency:      'ضروری',
  other:          'سایر',
};

const STATUS: Record<LoanStatus, { label: string; variant: 'default' | 'success' | 'danger' }> = {
  active:    { label: 'فعال',       variant: 'default' },
  paid_off:  { label: 'تسویه شده',   variant: 'success' },
  cancelled: { label: 'لغو شده',     variant: 'danger' },
};

export default async function LoansListPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listLoansAction(tenantId, { per_page: 100 });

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
          <h1 className="text-2xl font-bold">وام‌ها</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            مدیریت وام‌های پرسنل — اقساط فعال خودکار از فیش حقوقی کسر می‌شوند
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/payroll/loans/new`}>
          <Button iconStart={<Plus size={14} />}>وام جدید</Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <Wallet size={22} className="text-[var(--text-tertiary)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold">هنوز وامی ثبت نشده</h3>
            <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
              برای ثبت اقساط در فیش حقوقی پرسنل، یک وام فعال برای ایشان ایجاد کنید.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">شماره وام</th>
                <th className="text-right font-medium px-4 py-3">پرسنل</th>
                <th className="text-right font-medium px-4 py-3">نوع</th>
                <th className="text-right font-medium px-4 py-3">شروع</th>
                <th className="text-end font-medium px-4 py-3">اصل وام</th>
                <th className="text-end font-medium px-4 py-3">قسط ماهانه</th>
                <th className="text-center font-medium px-4 py-3">اقساط</th>
                <th className="text-end font-medium px-4 py-3">مانده</th>
                <th className="text-center font-medium px-4 py-3">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {items.map((l) => (
                <tr key={l.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    <Link
                      href={`/tenants/${tenantId}/payroll/loans/${l.id}`}
                      className="text-[var(--brand-primary)] hover:underline"
                    >
                      {l.loan_no}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/tenants/${tenantId}/payroll/employees/${l.employee_id}`}
                      className="font-medium hover:underline"
                    >
                      {l.employee_name}
                    </Link>
                    <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{l.employee_personnel_code}</div>
                  </td>
                  <td className="px-4 py-3"><Badge variant="default" size="sm">{TYPE_LABEL[l.loan_type]}</Badge></td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">{formatDate(l.start_date)}</td>
                  <td className="px-4 py-3 text-end tabular-nums">{formatNumber(l.principal_amount)}</td>
                  <td className="px-4 py-3 text-end tabular-nums">{formatNumber(l.installment_amount)}</td>
                  <td className="px-4 py-3 text-center text-xs tabular-nums">
                    {toFa(l.paid_installments)} / {toFa(l.installment_count)}
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums font-bold">{formatNumber(l.remaining_amount)}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={STATUS[l.status].variant} size="sm">{STATUS[l.status].label}</Badge>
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
