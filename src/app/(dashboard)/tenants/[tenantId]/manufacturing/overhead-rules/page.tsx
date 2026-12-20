import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { SectionGuard } from '@/features/rbac/server/SectionGuard';
import { OverheadRulesManager } from '@/features/manufacturing/components/OverheadRulesManager';
export const metadata = { title: 'قواعد سربار تولید' };
export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) { const { tenantId } = await params; return <SectionGuard tenantId={tenantId} perm="prd:cost:read"><TenantModulePageContainer><RouteBreadcrumbs tenantId={tenantId} /><OverheadRulesManager tenantId={tenantId} /></TenantModulePageContainer></SectionGuard>; }
