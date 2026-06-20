import Link from 'next/link';
import { Plus, Wrench, PackageCheck } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listMaintenanceAction } from '@/features/fixedassets/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate } from '@/lib/utils';
import type { MaintenanceType } from '@/features/fixedassets/types';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'تعمیرات دارایی' };

const TYPE_LABEL: Record<MaintenanceType, { label: string; variant: 'default' | 'info' | 'warning' }> = {
  routine:    { label: 'نگه‌داری دوره‌ای', variant: 'default' },
  repair:     { label: 'تعمیر',           variant: 'info' },
  overhaul:   { label: 'اورهال',          variant: 'warning' },
  inspection: { label: 'بازرسی',          variant: 'default' },
};

export default async function MaintenanceListPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listMaintenanceAction(tenantId, { per_page: 100 });

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const items = result.data.data ?? [];
  const totalCost = items.reduce((s, m) => s + Number(m.cost), 0);
  const capitalizedCount = items.filter((m) => m.capitalize).length;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <h1 className="text-2xl font-bold">تعمیرات دارایی</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            ثبت تعمیرات و نگه‌داری — با گزینه capitalize برای تعمیرات سرمایه‌ای
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/fixed-assets/maintenance/new`}>
          <Button iconStart={<Plus size={14} />}>تعمیر جدید</Button>
        </Link>
      </div>

      {items.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-5">
          <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">تعداد رکورد</p><p className="text-lg font-bold tabular-nums mt-1">{items.length}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">مجموع هزینه</p><p className="text-lg font-bold tabular-nums mt-1">{formatNumber(totalCost)}</p></CardContent></Card>
          <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">تعمیرات سرمایه‌ای</p><p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-primary)]">{capitalizedCount}</p></CardContent></Card>
        </div>
      )}

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <Wrench size={22} className="text-[var(--text-tertiary)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold">هنوز تعمیری ثبت نشده</h3>
            <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
              برای ثبت تعمیرات، روی «تعمیر جدید» کلیک کنید.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">شماره</th>
                <th className="text-right font-medium px-4 py-3">تاریخ</th>
                <th className="text-right font-medium px-4 py-3">دارایی</th>
                <th className="text-right font-medium px-4 py-3">شرح</th>
                <th className="text-center font-medium px-4 py-3">نوع</th>
                <th className="text-center font-medium px-4 py-3">سرمایه‌ای</th>
                <th className="text-end font-medium px-4 py-3">هزینه</th>
              </tr>
            </thead>
            <tbody>
              {items.map((m) => (
                <tr key={m.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    <Link
                      href={`/tenants/${tenantId}/fixed-assets/maintenance/${m.id}`}
                      className="text-[var(--brand-primary)] hover:underline"
                    >
                      {m.maintenance_no}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">{formatDate(m.maintenance_date)}</td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/tenants/${tenantId}/fixed-assets/assets/${m.asset_id}`}
                      className="text-[var(--brand-primary)] hover:underline font-medium"
                    >
                      {m.asset_no}
                    </Link>
                    <div className="text-xs text-[var(--text-tertiary)] mt-0.5">{m.asset_name}</div>
                  </td>
                  <td className="px-4 py-3 max-w-md truncate" title={m.description}>{m.description}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={TYPE_LABEL[m.maintenance_type].variant} size="sm">
                      {TYPE_LABEL[m.maintenance_type].label}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-center">
                    {m.capitalize ? (
                      <PackageCheck size={14} className="text-[var(--brand-primary)] mx-auto" />
                    ) : (
                      <span className="text-xs text-[var(--text-tertiary)]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-end tabular-nums font-bold">{formatNumber(m.cost)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
