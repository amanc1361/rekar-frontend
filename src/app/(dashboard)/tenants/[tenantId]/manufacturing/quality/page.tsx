import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { SectionGuard } from '@/features/rbac/server/SectionGuard';
import { QualityTemplateManager } from '@/features/manufacturing/components/QualityTemplateManager';
export const metadata = { title: 'چک‌لیست‌های کیفیت تولید' };
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
 const { tenantId } = await params;
 return <SectionGuard tenantId={tenantId} perm="prd:quality:read"><TenantModulePageContainer><RouteBreadcrumbs tenantId={tenantId} /><QualityTemplateManager tenantId={tenantId} /></TenantModulePageContainer></SectionGuard>;
}
