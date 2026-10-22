import Link from 'next/link';
import { Alert } from '@/components/ui';
import { getRetailFiscalYearAction } from '@/features/retail/fiscal-year';
import { getProductDetailAction } from '@/features/inventory/catalog/actions';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';
import { listTransactionTypesAction } from '@/features/inventory/transactions/actions';
import { OpeningForm } from '@/features/retail/CatalogForms';
import { openingType, simpleVariant } from '@/features/retail/catalog';
import { requireRetailOperation } from '@/features/retail/server';
import { retailBase } from '@/features/retail/access';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';

export default async function Page({ params, searchParams }: { params: Promise<{ tenantId: string }>; searchParams: Promise<{ product?: string }> }) {
  const { tenantId } = await params; await requireRetailOperation(tenantId, 'createOpening');
  const { product: productId } = await searchParams;
  if (!productId) return <Link className="underline" href={`${retailBase(tenantId)}/products`}>ابتدا کالا را انتخاب کنید.</Link>;
  const [product, warehouses, fiscalYear, types] = await Promise.all([
    getProductDetailAction(tenantId, productId), listWarehousesAction(tenantId), getRetailFiscalYearAction(tenantId), listTransactionTypesAction(tenantId, 'receipt'),
  ]);
  if (product.status === 'error') return <Alert variant="danger">{product.message}</Alert>;
  if (warehouses.status === 'error') return <Alert variant="danger">{warehouses.message}</Alert>;
  if (fiscalYear.status === 'error') return <Alert variant="danger">{fiscalYear.message}</Alert>;
  if (types.status === 'error') return <Alert variant="danger">{types.message}</Alert>;
  if (!simpleVariant(product.data)) return <Alert variant="info">رسید این کالا را به دلیل ساختار یا ردیابی آن، در محیط کامل ثبت کنید.</Alert>;
  if (!fiscalYear.data || fiscalYear.data.status !== 'open') return <Alert variant="warning">ابتدا یک سال مالی باز را در محیط کامل فعال کنید.</Alert>;
  if (!openingType(types.data)) return <Alert variant="warning">نوع رسید موجودی اول دوره با اتصال حسابداری آماده نیست. تنظیمات را در محیط کامل بررسی کنید.</Alert>;
  return <><RetailPageHeader title="موجودی اولیه کالا" description="مقدار و بهای خرید موجودی هنگام شروع کار را وارد کنید؛ قیمت فروش از این فرم تغییر نمی‌کند." />
    <OpeningForm tenantId={tenantId} product={product.data} warehouses={warehouses.data.filter((w) => w.is_active)} minDate={fiscalYear.data.start_date.slice(0, 10)} maxDate={fiscalYear.data.end_date.slice(0, 10)} />
  </>;
}
