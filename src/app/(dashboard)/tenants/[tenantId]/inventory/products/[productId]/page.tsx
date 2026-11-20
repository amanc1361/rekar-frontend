import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { ProductEditor } from '@/features/inventory/catalog/ProductEditor';
import { getProductDetailAction } from '@/features/inventory/catalog/actions';
import { loadEditorData } from '../editorData';

export const metadata = { title: 'ویرایش کالا' };

type Props = { params: Promise<{ tenantId: string; productId: string }>; searchParams: Promise<{ created?: string; tax?: string; tax_saved?: string; tax_mapping_error?: string }> };

/** ویرایش کالا — همان فرم تعریف */
export default async function ProductPage({ params, searchParams }: Props) {
  const { tenantId, productId } = await params;
  const { created, tax, tax_saved: taxSaved, tax_mapping_error: taxMappingError } = await searchParams;
  const [data, product] = await Promise.all([loadEditorData(tenantId), getProductDetailAction(tenantId, productId)]);
  return (
    <TenantModulePageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="mt-1 text-2xl font-bold text-[var(--text-primary)]">
          {product.status === 'success' ? product.data.name : 'کالا'}
        </h1>
      </div>
      {created && <Alert variant="success" className="mb-4">کالا ثبت شد.{tax === '1' && ' شناسه مالیاتی را می‌توانید همین‌جا ثبت کنید.'}</Alert>}
      {taxSaved === '1' && <Alert variant="success" className="mb-3">شناسه مالیاتی کالا ذخیره شد.</Alert>}
      {taxMappingError && <Alert variant="danger" className="mb-4">کالا ثبت شد، اما نگاشت مالیاتی ذخیره نشد. شناسه و واحد رسمی را بررسی و دوباره ذخیره کنید.</Alert>}
      {product.status === 'error' ? <Alert variant="danger">{product.message}</Alert>
        : data.error ? <Alert variant="danger">{data.error}</Alert> : (
          <ProductEditor openTax={tax === '1' || !!taxMappingError} key={product.data.updated_at} tenantId={tenantId} product={product.data} units={data.units}
            categories={data.categories} taxProfiles={data.taxProfiles} priceLists={data.priceLists} attributes={data.attributes} />
        )}
    </TenantModulePageContainer>
  );
}
