import Link from 'next/link';
import { FileBarChart } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { requirePermission } from '@/features/rbac/server/guard';
import { REPORTS } from '@/features/inventory/accounting-reports/types';

export const metadata = { title: 'گزارش‌های حسابداری انبار' };

export default async function InventoryAccountingReportsPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requirePermission(tenantId, 'inv:accounting_report:read');
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-1 mt-1 text-2xl font-bold text-[var(--text-primary)]">گزارش‌های حسابداری انبار</h1>
      <p className="mb-4 text-sm text-[var(--text-secondary)]">مقدار، فی و مبلغ کالا از حرکت‌های قطعی انبار — میانگین موزون متحرک و FIFO</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {REPORTS.map((r) => (
          <Link key={r.key} href={`/tenants/${tenantId}/inventory/accounting-reports/${r.key}`}
            className="flex gap-3 rounded-lg border border-[var(--border-primary)] p-4 transition-colors hover:border-[var(--color-brand-500,#6366f1)]">
            <FileBarChart size={20} className="mt-0.5 shrink-0 text-[var(--text-tertiary)]" />
            <div><div className="font-semibold">{r.title}</div><div className="mt-1 text-xs text-[var(--text-secondary)]">{r.description}</div></div>
          </Link>
        ))}
      </div>
    </TenantModulePageContainer>
  );
}
