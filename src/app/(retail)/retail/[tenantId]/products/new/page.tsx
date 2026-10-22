import { Alert } from '@/components/ui';
import { listPriceListsAction, listTaxProfilesAction, listUnitsAction, nextProductCodeAction } from '@/features/inventory/catalog/actions';
import { SimpleProductForm } from '@/features/retail/CatalogForms';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';
import { requireRetailOperation } from '@/features/retail/server';

export default async function Page({ params }: { params: Promise<{ tenantId: string }> }) {
  const { tenantId } = await params; await requireRetailOperation(tenantId, 'createProduct');
  const [units, lists, taxes, code] = await Promise.all([listUnitsAction(tenantId), listPriceListsAction(tenantId), listTaxProfilesAction(tenantId), nextProductCodeAction(tenantId)]);
  if (units.status === 'error') return <Alert variant="danger">{units.message}</Alert>;
  if (lists.status === 'error') return <Alert variant="danger">{lists.message}</Alert>;
  if (taxes.status === 'error') return <Alert variant="danger">{taxes.message}</Alert>;
  return <><RetailPageHeader title="تعریف کالای ساده" description="نام، واحد، بارکد و قیمت فروش را وارد کنید." /><SimpleProductForm tenantId={tenantId} units={units.data} priceLists={lists.data} taxes={taxes.data} nextCode={code} /></>;
}
