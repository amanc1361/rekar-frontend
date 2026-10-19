import Link from 'next/link';
import { FileBarChart } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { hasAny, loadPermissions } from '@/features/rbac/server/guard';
import { notFound } from 'next/navigation';
import { REPORT_MENU } from '@/features/treasury/reports/defs';

export const metadata = { title: 'گزارش‌های خزانه‌داری' };

export default async function TreasuryReportsPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  const ctx = await loadPermissions(tenantId);
  if (!hasAny(ctx, ['treasury:report:read', 'acc:report:read'])) notFound();
  const treasury = hasAny(ctx, ['treasury:report:read']);
  const items = REPORT_MENU.filter((r) => treasury || r.key === 'party-turnover');
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">گزارش‌های خزانه‌داری</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((r) => (
          <Link key={r.key} href={`/tenants/${tenantId}/treasury/${r.href ?? `reports/${r.key}`}`}
            className="flex gap-3 rounded-lg border border-[var(--border-primary)] p-4 transition-colors hover:border-[var(--color-brand-500,#6366f1)]">
            <FileBarChart size={20} className="mt-0.5 shrink-0 text-[var(--text-tertiary)]" />
            <div><div className="font-semibold">{r.title}</div><div className="mt-1 text-xs text-[var(--text-secondary)]">{r.description}</div></div>
          </Link>
        ))}
      </div>
    </TenantModulePageContainer>
  );
}
