import Link from 'next/link';
import { Plus, FileText } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listContractsAction } from '@/features/payroll/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import type { ContractType } from '@/features/payroll/types';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'احکام استخدام' };

const TYPE_LABEL: Record<ContractType, string> = {
  permanent: 'دائم',
  temporary: 'موقت',
  project:   'پروژه‌ای',
  hourly:    'ساعتی',
};

export default async function ContractsListPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listContractsAction(tenantId, { per_page: 100 });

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
          <h1 className="text-2xl font-bold">احکام استخدام</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            مدیریت احکام پرسنل — حقوق پایه، مزایا، نوع قرارداد
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/payroll/contracts/new`}>
          <Button iconStart={<Plus size={14} />}>حکم جدید</Button>
        </Link>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <FileText size={22} className="text-[var(--text-tertiary)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold">هنوز حکمی صادر نشده</h3>
            <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
              برای صدور فیش حقوقی، ابتدا برای پرسنل یک حکم استخدام صادر کنید.
            </p>
            <div className="mt-5">
              <Link href={`/tenants/${tenantId}/payroll/contracts/new`}>
                <Button iconStart={<Plus size={14} />}>صدور اولین حکم</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">شماره حکم</th>
                <th className="text-right font-medium px-4 py-3">پرسنل</th>
                <th className="text-right font-medium px-4 py-3">سمت</th>
                <th className="text-right font-medium px-4 py-3">نوع</th>
                <th className="text-right font-medium px-4 py-3">شروع</th>
                <th className="text-end font-medium px-4 py-3">حقوق پایه</th>
                <th className="text-end font-medium px-4 py-3">جمع مزایا</th>
                <th className="text-center font-medium px-4 py-3">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    <Link
                      href={`/tenants/${tenantId}/payroll/contracts/${c.id}`}
                      className="text-[var(--brand-primary)] hover:underline"
                    >
                      {c.contract_no}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/tenants/${tenantId}/payroll/employees/${c.employee_id}`}
                      className="font-medium hover:underline"
                    >
                      {c.employee_name}
                    </Link>
                    <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{c.employee_personnel_code}</div>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">{c.position_title || '—'}</td>
                  <td className="px-4 py-3"><Badge variant="default" size="sm">{TYPE_LABEL[c.contract_type]}</Badge></td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">{formatDate(c.start_date)}</td>
                  <td className="px-4 py-3 text-end tabular-nums">{formatNumber(c.base_salary)}</td>
                  <td className="px-4 py-3 text-end tabular-nums">{formatNumber(c.total_monthly_allowances)}</td>
                  <td className="px-4 py-3 text-center">
                    {c.is_active
                      ? <Badge variant="success" size="sm">فعال</Badge>
                      : <Badge variant="warning" size="sm">غیرفعال</Badge>}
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
