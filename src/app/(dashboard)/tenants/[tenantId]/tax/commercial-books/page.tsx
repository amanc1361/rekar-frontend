import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { requirePermission } from '@/features/rbac/server/guard';
import { CommercialBooks } from '@/features/tax/books/CommercialBooks';

type Params = { tenantId: string };

export const metadata = { title: 'گزارش دفاتر تجاری' };

export default async function CommercialBooksPage({ params }: { params: Promise<Params> }) {
  const { tenantId } = await params;
  await requirePermission(tenantId, 'tax:books:read', `/tenants/${tenantId}/tax`);
  return (
    <TenantModulePageContainer>
      <div className="space-y-6">
        <div>
          <RouteBreadcrumbs tenantId={tenantId} />
          <h1 className="text-2xl font-bold">گزارش دفاتر تجاری</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">ردیف‌های اسناد حسابداری در بازه‌ی تاریخ (دفتر روزنامه)؛ خروجی Excel بر قالب اداره‌ی مالیات</p>
        </div>
        <CommercialBooks tenantId={tenantId} />
      </div>
    </TenantModulePageContainer>
  );
}
