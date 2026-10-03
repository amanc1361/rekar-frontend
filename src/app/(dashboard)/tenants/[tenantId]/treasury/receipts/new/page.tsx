import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { requirePermission } from '@/features/rbac/server/guard';
import { VoucherForm } from '@/features/treasury/vouchers/VoucherForm';

export const metadata = { title: 'قبض دریافت تازه' };

/** از «ثبت و تسویه»ی فاکتور: ?party=…&amount=…&note=… */
export default async function NewVoucherPage({ params, searchParams }: {
  params: Promise<{ tenantId: string }>; searchParams: Promise<{ party?: string; amount?: string; note?: string }>;
}) {
  const { tenantId } = await params;
  const q = await searchParams;
  await requirePermission(tenantId, 'treasury:receipt:create');
  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="mb-4 mt-1 text-2xl font-bold text-[var(--text-primary)]">قبض دریافت تازه</h1>
      <VoucherForm tenantId={tenantId} kind="receipt" initialPartyId={q.party} initialAmount={q.amount?.replace(/\D/g, '')} note={q.note} />
    </TenantModulePageContainer>
  );
}
