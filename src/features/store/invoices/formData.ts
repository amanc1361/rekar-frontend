import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';
import { invoiceMetaAction } from './actions';
import type { InvoiceKind } from './types';
import { getMyEntitlementsAction } from '@/features/subscription/actions';
import { buildFeatureGate } from '@/features/subscription/lib/entitlements';
import { getRetailFiscalYearAction } from '@/features/retail/fiscal-year';

/** داده‌ی مشترک فرم فاکتور (ثبت، ویرایش، کپی) — دوره مالی فعال همان انتخاب سوییچر */
export async function loadInvoiceFormData(kind: InvoiceKind, tenantId: string, retail = false) {
  const [fy, wh, meta, ent] = await Promise.all([(retail ? getRetailFiscalYearAction : getActiveFiscalYearAction)(tenantId), listWarehousesAction(tenantId), invoiceMetaAction(kind, tenantId),
    getMyEntitlementsAction(tenantId)]);
  return {
    fiscalYear: fy.status === 'success' ? fy.data : null,
    warehouses: wh.status === 'success' ? wh.data.filter((w) => w.is_active && (kind === 'purchase' || !w.sale_blocked)).map((w) => ({ id: w.id, name: w.name, is_default: w.is_default })) : [],
    defaultVatRate: meta.status === 'success' ? meta.data.default_vat_rate : '0',
    nextNumber: meta.status === 'success' ? meta.data.next_number : 1,
    sendToTaxpayerDefault: meta.status === 'success' ? meta.data.send_to_taxpayer_default ?? false : false,
    // گزینه‌ی «ارسال به سامانه مودیان» فقط با ماژول سامانه مالیاتی
    taxEnabled: buildFeatureGate(ent.status === 'success' ? ent.data : null).isModuleEnabled('MOADIAN'),
  };
}
