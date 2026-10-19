import 'server-only';
import { listCategoriesAction } from '@/features/inventory/actions';
import { listAttributesAction, listPriceListsAction, listTaxProfilesAction, listUnitsAction } from '@/features/inventory/catalog/actions';

/** داده‌ی پایه‌ی فرم کالا — موازی، یک بار برای هر صفحه */
export async function loadEditorData(tenantId: string) {
  const [units, categories, taxes, lists, attrs] = await Promise.all([
    listUnitsAction(tenantId), listCategoriesAction(tenantId), listTaxProfilesAction(tenantId),
    listPriceListsAction(tenantId), listAttributesAction(tenantId),
  ]);
  const error = [units, categories, taxes, lists, attrs].find((r) => r.status === 'error');
  return {
    error: error && error.status === 'error' ? error.message : null,
    units: units.status === 'success' ? units.data : [],
    categories: categories.status === 'success' ? categories.data : [],
    taxProfiles: taxes.status === 'success' ? taxes.data : [],
    priceLists: lists.status === 'success' ? lists.data : [],
    attributes: attrs.status === 'success' ? attrs.data : [],
  };
}
