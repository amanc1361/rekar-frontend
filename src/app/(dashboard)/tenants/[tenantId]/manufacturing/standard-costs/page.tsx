import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { SectionGuard } from '@/features/rbac/server/SectionGuard';
import { StandardCostManager } from '@/features/manufacturing/components/StandardCostManager';
export const metadata = { title: 'بهای استاندارد تولید' };
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
 const { tenantId } = await params;
 return <SectionGuard tenantId={tenantId} perm="prd:cost:read"><TenantModulePageContainer><RouteBreadcrumbs tenantId={tenantId} /><StandardCostManager tenantId={tenantId} /></TenantModulePageContainer></SectionGuard>;
}
