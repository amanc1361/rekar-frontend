import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';
import { purchaseMetaAction } from './actions';

/** داده‌ی مشترک فرم فاکتور خرید (ثبت، ویرایش، کپی) — دوره مالی فعال همان انتخاب سوییچر */
export async function loadPurchaseFormData(tenantId: string) {
  const [fy, wh, meta] = await Promise.all([getActiveFiscalYearAction(tenantId), listWarehousesAction(tenantId), purchaseMetaAction(tenantId)]);
  return {
    fiscalYear: fy.status === 'success' ? fy.data : null,
    warehouses: wh.status === 'success' ? wh.data.filter((w) => w.is_active).map((w) => ({ id: w.id, name: w.name, is_default: w.is_default })) : [],
    defaultVatRate: meta.status === 'success' ? meta.data.default_vat_rate : '0',
    nextNumber: meta.status === 'success' ? meta.data.next_number : 1,
  };
}
