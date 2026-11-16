import type { ProductDetail } from '@/features/inventory/catalog/types';
import type { TransactionType } from '@/features/inventory/transactions/types';

export const ids = {
  product: '11111111-1111-4111-8111-111111111111', unit: '22222222-2222-4222-8222-222222222222',
  list: '33333333-3333-4333-8333-333333333333', warehouse: '44444444-4444-4444-8444-444444444444',
  variant: '55555555-5555-4555-8555-555555555555', type: '66666666-6666-4666-8666-666666666666',
};
export const product = (): ProductDetail => ({
  id: ids.product, code: '100', name: 'کالا', description: 'keep me', category_id: null, product_type: 'goods', base_unit_id: ids.unit,
  base_unit_name: 'عدد', structure_type: 'simple', tracking_type: 'none', reorder_point: '7', tax_profile_id: null, is_active: true,
  has_transactions: true, units: [{ id: 'base', unit_id: ids.unit, unit_name: 'عدد', is_base: true, conversion_factor: '1', is_active: true },
    { id: 'pack', unit_id: 'pack-unit', unit_name: 'بسته', is_base: false, conversion_factor: '12', is_active: false }],
  attributes: [], images: [], parametric: null, specification_definitions: [], specification_values: {}, created_at: '', updated_at: '',
  variants: [{ id: ids.variant, sku: 'keep-sku', is_default: true, is_active: true, label: '', has_transactions: true, values: [], specification_values: {},
    barcodes: [{ id: 'barcode', barcode: '00012', unit_id: null, is_primary: true, is_active: true }],
    prices: [{ id: 'target', price_list_id: ids.list, unit_id: null, price: '100', start_date: null, end_date: null, is_active: true },
      { id: 'other', price_list_id: 'other-list', unit_id: null, price: '90', start_date: '2026-01-01', end_date: '2026-12-01', is_active: false }],
  }],
});
export const transactionType = (): TransactionType => ({ id: ids.type, code: 'INV_R_OPENING', title: 'افتتاحیه', direction: 'receipt',
  accounting_document_type_id: 'posting-type', accounting_document_code: 'BEGINING_INV_RECIEPT', requires_accounting: true,
  requires_counterparty: false, requires_project: false, requires_destination_warehouse: false, requires_cost_center: false,
  is_system: false, is_active: true, sort_order: 1, in_use: false });

