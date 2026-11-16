import { z } from 'zod';
import type { ProductDetail, SaveProductRequest } from '@/features/inventory/catalog/types';
import type { PartyInput } from '@/features/store/parties/types';
import type { TransactionType } from '@/features/inventory/transactions/types';

export const latin = (value: string) => value.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
  .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).trim();
const text = (max: number) => z.string().trim().max(max);
const decimal = z.string().transform((value) => latin(value).replace(/[,٬]/g, '').replace('٫', '.'))
  .pipe(z.string().regex(/^\d{1,16}(\.\d{1,4})?$/, 'عدد معتبر با حداکثر چهار رقم اعشار وارد کنید.'));
export const productInput = z.object({
  code: text(50).min(1, 'کد کالا را وارد کنید.'), name: text(200).min(1, 'نام کالا را وارد کنید.'),
  unitId: z.string().uuid('واحد کالا را انتخاب کنید.'), barcode: text(100).transform(latin),
  priceListId: z.string().uuid('فهرست قیمت را انتخاب کنید.'), price: decimal,
  taxProfileId: z.union([z.string().uuid(), z.literal('')]),
});
export type SimpleProductInput = z.input<typeof productInput>;
export const priceInput = z.object({ priceListId: z.string().uuid(), price: decimal });
export const customerInput = z.object({
  name: text(200).min(1, 'نام مشتری را وارد کنید.'),
  mobile: text(30).transform((value) => latin(value).replace(/[\s-]/g, '')).refine((value) => !value || /^(\+98|0098|98|0)?9\d{9}$/.test(value), 'شماره موبایل نامعتبر است.'),
  address: text(1000),
});
export type SimpleCustomerInput = z.input<typeof customerInput>;
export const openingInput = z.object({
  productId: z.string().uuid(), warehouseId: z.string().uuid('انبار را انتخاب کنید.'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'تاریخ را انتخاب کنید.').refine((date) => {
    const parsed = new Date(`${date}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
  }, 'تاریخ نامعتبر است.'),
  quantity: decimal.refine((value) => /[1-9]/.test(value), 'مقدار باید بیشتر از صفر باشد.'),
  unitCost: decimal, description: text(1000), receiptSpecificationValues: z.record(z.string(), z.string()).default({}),
});
export type OpeningInput = z.input<typeof openingInput>;

export function simpleProductBody(input: z.output<typeof productInput>): SaveProductRequest {
  return {
    code: input.code, name: input.name, description: '', category_id: null, product_type: 'goods',
    base_unit_id: input.unitId, structure_type: 'simple', tracking_type: 'none', reorder_point: '0',
    tax_profile_id: input.taxProfileId || null, is_active: true, units: [], parametric: null, sku: null,
    barcodes: input.barcode ? [{ barcode: input.barcode, unit_id: null, is_primary: true }] : [],
    prices: [{ price_list_id: input.priceListId, price: input.price, unit_id: null, start_date: null, end_date: null, is_active: true }],
    attribute_ids: [], variants: [], specification_definitions: [], specification_values: {},
  };
}

export function simpleCustomerBody(input: z.output<typeof customerInput>): PartyInput {
  return {
    code: '', name: input.name, mobile: input.mobile, address: input.address, party_type: 'buyer_seller', legal_kind: 'individual',
    national_id: '', economic_code: '', phone: '', email: '', country_id: null, province_id: null, city_id: null, postal_code: '',
    send_activity_by_sms: false, send_activity_by_email: false, is_active: true, description: '', opening_status: 'none', opening_amount: '0',
  };
}

export function simpleVariant(product: ProductDetail) {
  if (product.structure_type !== 'simple' || product.tracking_type !== 'none' || product.product_type !== 'goods' ||
      (product.parametric && product.parametric.mode !== 'per_unit') || product.variants.length !== 1 || !product.is_active) return null;
  const variant = product.variants[0];
  return variant.is_active && variant.is_default ? variant : null;
}

/** Refuse dated/ambiguous prices. Preserve every other list, unit, barcode and product setting. */
export function withSimplePrice(product: ProductDetail, priceListId: string, price: string): SaveProductRequest | null {
  const variant = simpleVariant(product);
  if (!variant) return null;
  // The public save contract cannot preserve inactive barcodes. Leave those products to the full editor.
  if (variant.barcodes.some((barcode) => !barcode.is_active)) return null;
  const matching = variant.prices.filter((p) => p.price_list_id === priceListId && (!p.unit_id || p.unit_id === product.base_unit_id));
  if (matching.length > 1 || matching.some((p) => p.start_date || p.end_date)) return null;
  const retained = variant.prices.filter((p) => !matching.includes(p)).map(({ id: _id, ...p }) => p);
  return {
    code: product.code, name: product.name, description: product.description, category_id: product.category_id, product_type: product.product_type,
    base_unit_id: product.base_unit_id, structure_type: product.structure_type, tracking_type: product.tracking_type,
    reorder_point: product.reorder_point, tax_profile_id: product.tax_profile_id, is_active: product.is_active, parametric: product.parametric,
    units: product.units.filter((u) => !u.is_base).map((u) => ({ unit_id: u.unit_id, conversion_factor: u.conversion_factor, is_active: u.is_active })),
    sku: variant.sku, barcodes: variant.barcodes.map((b) => ({ barcode: b.barcode, unit_id: b.unit_id, is_primary: b.is_primary })),
    prices: [...retained, { price_list_id: priceListId, price, unit_id: null, start_date: null, end_date: null, is_active: true }],
    attribute_ids: [], variants: [], specification_definitions: product.specification_definitions ?? [], specification_values: product.specification_values ?? {},
  };
}

export function openingType(types: TransactionType[]) {
  return types.find((type) => type.code === 'INV_R_OPENING' && type.direction === 'receipt' && type.is_active && !type.is_system &&
    type.requires_accounting && !!type.accounting_document_type_id && !type.requires_counterparty && !type.requires_project &&
    !type.requires_destination_warehouse && !type.requires_cost_center);
}

export function retailListQuery(query: { q?: string; by?: string; page?: string }) {
  const value = Number(query.page);
  return { q: (query.q ?? '').trim().slice(0, 200), by: ['name', 'code', 'barcode'].includes(query.by ?? '') ? query.by! : 'name',
    page: Number.isSafeInteger(value) && value > 0 ? Math.min(value, 100000) : 1 };
}
