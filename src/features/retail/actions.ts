'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireRetailOperation } from './server';
import { retailBase } from './access';
import { customerInput, openingInput, openingType, priceInput, productInput, simpleCustomerBody, simpleProductBody, simpleVariant, withSimplePrice, type OpeningInput, type SimpleCustomerInput, type SimpleProductInput } from './catalog';
import { createProductAction, getProductDetailAction, listPriceListsAction, listTaxProfilesAction, listUnitsAction, updateProductAction } from '@/features/inventory/catalog/actions';
import { createPartyAction } from '@/features/store/parties/actions';
import { createTransactionAction, finalizeTransactionAction, getTransactionAction, listTransactionTypesAction } from '@/features/inventory/transactions/actions';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';
import type { ActionResult } from '@/features/auth/types';

const fail = (message: string): ActionResult<never> => ({ status: 'error', message });
function refresh(tenantId: string) { revalidatePath(retailBase(tenantId), 'layout'); }
const validList = (list: { is_active: boolean; currency_code: string; base_price_list_id: string | null }) => list.is_active && list.currency_code === 'IRR' && !list.base_price_list_id;

export async function createRetailProductAction(tenantId: string, input: SimpleProductInput) {
  await requireRetailOperation(tenantId, 'createProduct');
  const parsed = productInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const [units, lists, taxes] = await Promise.all([listUnitsAction(tenantId), listPriceListsAction(tenantId), listTaxProfilesAction(tenantId)]);
  if (units.status === 'error') return units;
  if (lists.status === 'error') return lists;
  if (taxes.status === 'error') return taxes;
  const data = parsed.data;
  if (!units.data.some((u) => u.id === data.unitId && u.is_active)) return fail('واحد انتخابی فعال نیست.');
  if (!lists.data.some((l) => l.id === data.priceListId && validList(l))) return fail('یک فهرست قیمت مستقل و فعال با واحد ریال انتخاب کنید.');
  if (data.taxProfileId && !taxes.data.some((t) => t.id === data.taxProfileId && t.is_active)) return fail('پروفایل مالیات انتخابی فعال نیست.');
  const result = await createProductAction(tenantId, simpleProductBody(data));
  if (result.status === 'success') refresh(tenantId);
  return result;
}

export async function updateRetailPriceAction(tenantId: string, productId: string, input: { priceListId: string; price: string }) {
  await requireRetailOperation(tenantId, 'updatePrice');
  if (!z.string().uuid().safeParse(productId).success) return fail('شناسه کالا نامعتبر است.');
  const parsed = priceInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const [product, lists] = await Promise.all([getProductDetailAction(tenantId, productId), listPriceListsAction(tenantId)]);
  if (product.status === 'error') return product;
  if (lists.status === 'error') return lists;
  if (!lists.data.some((l) => l.id === parsed.data.priceListId && validList(l))) return fail('فهرست قیمت باید مستقل، فعال و ریالی باشد.');
  const body = withSimplePrice(product.data, parsed.data.priceListId, parsed.data.price);
  if (!body) return fail('ویرایش این کالا یا قیمت تاریخ‌دار را از محیط کامل انجام دهید.');
  const result = await updateProductAction(tenantId, productId, body);
  if (result.status === 'success') refresh(tenantId);
  return result;
}

export async function createRetailCustomerAction(tenantId: string, input: SimpleCustomerInput) {
  await requireRetailOperation(tenantId, 'createCustomer');
  const parsed = customerInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const result = await createPartyAction(tenantId, simpleCustomerBody(parsed.data));
  if (result.status === 'success') refresh(tenantId);
  return result;
}

export async function createRetailOpeningAction(tenantId: string, input: OpeningInput) {
  await requireRetailOperation(tenantId, 'createOpening');
  const parsed = openingInput.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const data = parsed.data;
  const [product, warehouses, types, fiscalYear] = await Promise.all([
    getProductDetailAction(tenantId, data.productId), listWarehousesAction(tenantId), listTransactionTypesAction(tenantId, 'receipt'), getActiveFiscalYearAction(tenantId),
  ]);
  if (product.status === 'error') return product;
  if (warehouses.status === 'error') return warehouses;
  if (types.status === 'error') return types;
  if (fiscalYear.status === 'error') return fiscalYear;
  const variant = simpleVariant(product.data);
  if (!variant) return fail('برای کالای گونه‌دار یا دارای ردیابی از رسید انبار در محیط کامل استفاده کنید.');
  const missingSpecification = (product.data.specification_definitions ?? []).find((definition) => definition.scope === 'receipt' && definition.required && !data.receiptSpecificationValues[definition.id]?.trim());
  if (missingSpecification) return fail(`مقدار مشخصه «${missingSpecification.label}» الزامی است.`);
  const type = openingType(types.data);
  if (!type) return fail('نوع رسید موجودی اول دوره با اتصال حسابداری آماده نیست؛ تنظیمات را در محیط کامل بررسی کنید.');
  const fy = fiscalYear.data;
  if (!fy || fy.status !== 'open' || data.date < fy.start_date.slice(0, 10) || data.date > fy.end_date.slice(0, 10)) return fail('تاریخ باید در سال مالی فعال و باز باشد.');
  if (!warehouses.data.some((w) => w.id === data.warehouseId && w.is_active)) return fail('انبار انتخابی فعال نیست.');
  // One official draft. Finalization is a separate, retryable operation on this document ID.
  const result = await createTransactionAction(tenantId, {
    transaction_type_id: type.id, warehouse_id: data.warehouseId, document_date: data.date, description: data.description,
    destination_warehouse_id: null, counterparty_detail_id: null, project_detail_id: null, cost_center_id: null, fiscal_year_id: fy.id,
    lines: [{ variant_id: variant.id, unit_id: null, quantity: data.quantity, unit_cost: data.unitCost,
      batch_number: '', production_date: null, expiration_date: null, batch_id: null, serials: [], description: '',
      receipt_specification_values: data.receiptSpecificationValues,
      receipt_specification_definitions: (product.data.specification_definitions ?? []).filter((definition) => definition.scope === 'receipt') }],
  });
  if (result.status === 'success') refresh(tenantId);
  return result;
}

export async function finalizeRetailOpeningAction(tenantId: string, transactionId: string) {
  await requireRetailOperation(tenantId, 'finalizeOpening');
  if (!z.string().uuid().safeParse(transactionId).success) return fail('شناسه رسید نامعتبر است.');
  const document = await getTransactionAction(tenantId, transactionId);
  if (document.status === 'error') return document;
  if (document.data.type_code !== 'INV_R_OPENING' || document.data.direction !== 'receipt') return fail('این عملیات فقط برای رسید موجودی اول دوره است.');
  if (document.data.status === 'finalized') return document;
  if (document.data.status !== 'draft') return fail('رسید ابطال‌شده قابل قطعی‌سازی نیست.');
  const types = await listTransactionTypesAction(tenantId, 'receipt');
  if (types.status === 'error') return types;
  const type = openingType(types.data);
  if (!type || type.id !== document.data.transaction_type_id) return fail('اتصال حسابداری این نوع رسید آماده نیست.');
  const result = await finalizeTransactionAction(tenantId, transactionId);
  if (result.status === 'success') refresh(tenantId);
  return result;
}
