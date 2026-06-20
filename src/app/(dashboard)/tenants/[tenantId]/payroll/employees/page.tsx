import Link from 'next/link';
import { Plus, Users } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listEmployeesAction } from '@/features/payroll/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { formatDate, toFa } from '@/lib/utils';
import type { EmployeeStatus } from '@/features/payroll/types';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'پرسنل' };

function StatusBadge({ status }: { status: EmployeeStatus }) {
  const labels: Record<EmployeeStatus, { label: string; variant: 'success' | 'warning' | 'danger' }> = {
    active:     { label: 'فعال',          variant: 'success' },
    inactive:   { label: 'غیرفعال',       variant: 'warning' },
    terminated: { label: 'پایان همکاری',  variant: 'danger' },
  };
  const { label, variant } = labels[status];
  return <Badge variant={variant} size="sm">{label}</Badge>;
}

export default async function EmployeesListPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listEmployeesAction(tenantId, { per_page: 100 });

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
          <h1 className="text-2xl font-bold">پرسنل</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            مدیریت کارمندان شرکت — اطلاعات شخصی، بانکی، بیمه و وضعیت
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PrintButton filename="employees" />
          <Link href={`/tenants/${tenantId}/payroll/employees/new`}>
            <Button iconStart={<Plus size={14} />}>پرسنل جدید</Button>
          </Link>
        </div>
      </div>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <Users size={22} className="text-[var(--text-tertiary)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold">هنوز پرسنلی ثبت نشده</h3>
            <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
              برای شروع، اولین کارمند خود را اضافه کنید.
            </p>
            <div className="mt-5">
              <Link href={`/tenants/${tenantId}/payroll/employees/new`}>
                <Button iconStart={<Plus size={14} />}>افزودن اولین پرسنل</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">کد پرسنلی</th>
                <th className="text-right font-medium px-4 py-3">نام و نام خانوادگی</th>
                <th className="text-right font-medium px-4 py-3">کد ملی</th>
                <th className="text-right font-medium px-4 py-3">دپارتمان</th>
                <th className="text-right font-medium px-4 py-3">سمت</th>
                <th className="text-right font-medium px-4 py-3">تاریخ استخدام</th>
                <th className="text-center font-medium px-4 py-3">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {items.map((e) => (
                <tr key={e.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    <Link
                      href={`/tenants/${tenantId}/payroll/employees/${e.id}`}
                      className="text-[var(--brand-primary)] hover:underline"
                    >
                      {e.personnel_code}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-medium">{e.full_name}</td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-[var(--text-tertiary)]">
                    {toFa(e.national_id)}
                  </td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">{e.department_name || '—'}</td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">{e.position_title || '—'}</td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">{formatDate(e.hire_date)}</td>
                  <td className="px-4 py-3 text-center"><StatusBadge status={e.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
