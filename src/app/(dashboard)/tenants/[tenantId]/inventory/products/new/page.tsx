import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { ProductEditor } from '@/features/inventory/catalog/ProductEditor';
import { nextProductCodeAction } from '@/features/inventory/catalog/actions';
import { loadEditorData } from '../editorData';

export const metadata = { title: 'کالای جدید' };

type Props = { params: Promise<{ tenantId: string }> };

export default async function NewProductPage({ params }: Props) {
  const { tenantId } = await params;
  const [data, nextCode] = await Promise.all([loadEditorData(tenantId), nextProductCodeAction(tenantId)]);
  return (
    <TenantModulePageContainer>
      <div className="mb-3 sm:mb-4">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">کالای جدید</h1>
      </div>
      {data.error ? <Alert variant="danger">{data.error}</Alert> : (
        <ProductEditor tenantId={tenantId} units={data.units} categories={data.categories} taxProfiles={data.taxProfiles}
          priceLists={data.priceLists} attributes={data.attributes} nextCode={nextCode} />
      )}
    </TenantModulePageContainer>
  );
}
