import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { SectionGuard } from '@/features/rbac/server/SectionGuard';
import { RoutingManager } from '@/features/manufacturing/components/RoutingManager';
export const metadata = { title: 'مسیرها و مراکز کاری تولید' };
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  return <SectionGuard tenantId={tenantId} perm="prd:routing:read|prd:workcenter:read"><TenantModulePageContainer>
    <RouteBreadcrumbs tenantId={tenantId} /><h1 className="text-2xl font-bold mb-2">مسیرها و مراکز کاری</h1>
    <p className="text-sm text-[var(--text-tertiary)] mb-5">مراحل ترتیبی یا مستقل، نسخه مسیر و منابع عملیاتی</p>
    <RoutingManager tenantId={tenantId} />
  </TenantModulePageContainer></SectionGuard>;
}
