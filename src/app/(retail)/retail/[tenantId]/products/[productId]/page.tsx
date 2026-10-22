import Link from 'next/link';
import { Alert } from '@/components/ui';
import { getProductDetailAction, listPriceListsAction } from '@/features/inventory/catalog/actions';
import { SimplePriceForm } from '@/features/retail/CatalogForms';
import { simpleVariant } from '@/features/retail/catalog';
import { canRunRetailOperation, retailBase } from '@/features/retail/access';
import { requireRetailArea } from '@/features/retail/server';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';
import { retailLink } from '@/features/retail/ListControls';

export default async function Page({ params, searchParams }: { params: Promise<{ tenantId: string; productId: string }>; searchParams: Promise<{ created?: string }> }) {
  const { tenantId, productId } = await params; const { access } = await requireRetailArea(tenantId, 'products');
  const [product, lists, query] = await Promise.all([getProductDetailAction(tenantId, productId), listPriceListsAction(tenantId), searchParams]);
  if (product.status === 'error') return <Alert variant="danger">{product.message}</Alert>;
  if (lists.status === 'error') return <Alert variant="danger">{lists.message}</Alert>;
  const p = product.data; const simple = simpleVariant(p); const base = retailBase(tenantId);
  return <><RetailPageHeader title={p.name} description={`کد ${p.code} — واحد ${p.base_unit_name} — ${p.is_active ? 'فعال' : 'غیرفعال'}`} />
    {query.created && <div className="mb-5"><Alert variant="success">کالا و قیمت ثبت شدند. برای موجودی موجود در شروع کار، رسید موجودی اولیه ثبت کنید.</Alert></div>}
    <div className="mb-5 flex flex-wrap gap-4">
      {simple && canRunRetailOperation(access, 'createOpening') && <Link href={`${base}/inventory/new?product=${p.id}`} className={retailLink}>ثبت موجودی اولیه این کالا</Link>}
      <Link href={`${base}/products`} className="self-center text-sm underline">فهرست کالا و موجودی</Link>
      <Link href={`/tenants/${tenantId}/inventory/products/${p.id}`} className="self-center text-sm underline">ویرایش مشخصات در محیط کامل</Link>
    </div>
    {simple && canRunRetailOperation(access, 'updatePrice') ? <SimplePriceForm tenantId={tenantId} product={p} priceLists={lists.data} /> :
      <Alert variant="info">برای مشاهده یا ویرایش همه قیمت‌ها و مشخصات، از پیوند محیط کامل استفاده کنید. ویرایش قیمت به مجوز تغییر کالا نیاز دارد.</Alert>}
  </>;
}
