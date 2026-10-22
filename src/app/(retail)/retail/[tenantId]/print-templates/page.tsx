import { requireRetailArea } from '@/features/retail/server';
import { RetailStoreContainer as TenantModulePageContainer } from '@/features/retail/RetailStoreContainer';
import { Alert } from '@/components/ui';
import { listTemplatesAction } from '@/features/printtemplates/actions';
import { TemplatesManager } from '@/features/printtemplates/TemplatesManager';
import { normalizeConfig } from '@/features/printtemplates/presets';
import { loadPermissions } from '@/features/rbac/server/guard';

export const metadata = { title: 'قالب‌های چاپ' };

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params;
  await requireRetailArea(tenantId, 'printTemplates');
  const [r, perms] = await Promise.all([listTemplatesAction(tenantId), loadPermissions(tenantId)]);
  const canEdit = perms.isOwner || perms.permissions.has('store:print_template:manage');
  return (
    <TenantModulePageContainer>
      
      <div className="mb-5 mt-1">
        <h1 className="text-2xl font-bold">قالب‌های چاپ</h1>
        <p className="mt-1 text-sm text-[var(--text-tertiary)]">فاکتور و اسناد را با لوگو، رنگ، ستون‌ها و بخش‌های دلخواه طراحی کنید؛ صفحه‌بندی و انتقال جمع‌ها همیشه خودکار و درست است.</p>
      </div>
      {r.status === 'error' ? <Alert variant="danger">{r.message}</Alert> : (
        <TemplatesManager tenantId={tenantId} templates={r.data.map((t) => ({ ...t, config: normalizeConfig(t.config) }))} canEdit={canEdit} />
      )}
    </TenantModulePageContainer>
  );
}
