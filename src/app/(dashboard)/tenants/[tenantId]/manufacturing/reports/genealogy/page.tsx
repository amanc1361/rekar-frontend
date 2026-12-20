import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { SectionGuard } from '@/features/rbac/server/SectionGuard';
import { ProductionGenealogy } from '@/features/manufacturing/components/ProductionGenealogy';
export const metadata = { title: 'ردیابی مواد و محصولات تولید' };
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
 const { tenantId } = await params;
 return <SectionGuard tenantId={tenantId} perm="prd:trace:read"><TenantModulePageContainer><RouteBreadcrumbs tenantId={tenantId} /><ProductionGenealogy tenantId={tenantId} /></TenantModulePageContainer></SectionGuard>;
}
