import { requireRetailArea } from '@/features/retail/server';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { FileBarChart } from 'lucide-react';
import { RetailStoreContainer as TenantModulePageContainer } from '@/features/retail/RetailStoreContainer';
import { hasPermission, loadPermissions } from '@/features/rbac/server/guard';
import { PARTY_REPORTS } from '@/features/store/party-reports/defs';

export const metadata = { title: 'گزارش‌های طرف حساب' };

export default async function PartyReportsPage({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requireRetailArea(tenantId, 'partyReports');
  const ctx = await loadPermissions(tenantId);
  const items = PARTY_REPORTS.filter((r) => hasPermission(ctx, r.perm));
  if (!items.length) notFound();
  return (
    <TenantModulePageContainer>
      
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">گزارش‌های طرف حساب</h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((r) => (
          <Link key={r.key} href={`/retail/${tenantId}/party-reports/${r.key}`}
            className="flex gap-3 rounded-lg border border-[var(--border-primary)] p-4 transition-colors hover:border-[var(--color-brand-500,#6366f1)]">
            <FileBarChart size={20} className="mt-0.5 shrink-0 text-[var(--text-tertiary)]" />
            <div><div className="font-semibold">{r.title}</div><div className="mt-1 text-xs text-[var(--text-secondary)]">{r.description}</div></div>
          </Link>
        ))}
      </div>
    </TenantModulePageContainer>
  );
}
