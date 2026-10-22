import { describe, expect, it } from 'vitest';
import { customerInput, openingInput, openingType, productInput, retailListQuery, simpleCustomerBody, simpleProductBody, withSimplePrice } from './catalog';
import { ids, product, transactionType } from './catalog.fixtures';

describe('retail catalog contracts', () => {
  it('keeps money exact as decimal strings and preserves barcode leading zeros', () => {
    const parsed = productInput.parse({ code: '101', name: 'کالا', unitId: ids.unit, priceListId: ids.list, price: '۱۲٬۳۴۵٫۱۲۳۴', barcode: '۰۰۰۱۲', taxProfileId: '' });
    expect(simpleProductBody(parsed)).toMatchObject({ prices: [{ price: '12345.1234' }], barcodes: [{ barcode: '00012' }], structure_type: 'simple', tracking_type: 'none' });
  });
  it.each(['-1', 'NaN', 'Infinity', '1e5', '12.12345', ''])('rejects an invalid price %s', (price) => {
    expect(productInput.safeParse({ code: '1', name: 'x', unitId: ids.unit, priceListId: ids.list, price, barcode: '', taxProfileId: '' }).success).toBe(false);
  });
  it('creates a customer through the party contract with no invented balance or detail ID', () => {
    const body = simpleCustomerBody(customerInput.parse({ name: ' مشتری ', mobile: '۰۹۱۲ ۱۲۳ ۴۵۶۷', address: '' }));
    expect(body).toMatchObject({ name: 'مشتری', mobile: '09121234567', code: '', party_type: 'buyer_seller', opening_status: 'none', opening_amount: '0' });
    expect(body).not.toHaveProperty('accounting_detail_id');
  });
  it('rejects malformed mobile numbers', () => {
    expect(customerInput.safeParse({ name: 'x', mobile: '1234', address: '' }).success).toBe(false);
  });
  it('changes only the selected price while preserving settings, other prices and barcodes', () => {
    const p = product(); const body = withSimplePrice(p, ids.list, '200.5');
    expect(body).toMatchObject({ description: 'keep me', reorder_point: '7', sku: 'keep-sku', units: [{ unit_id: 'pack-unit', is_active: false }],
      barcodes: [{ barcode: '00012', is_primary: true }], prices: [{ price_list_id: 'other-list', price: '90', is_active: false, start_date: '2026-01-01' }, { price_list_id: ids.list, price: '200.5' }] });
    expect(p.variants[0].prices[0].price).toBe('100');
  });
  it('refuses ambiguous, dated, variable and inactive-barcode products', () => {
    const dated = product(); dated.variants[0].prices[0].start_date = '2026-01-01';
    const duplicate = product(); duplicate.variants[0].prices.push({ ...duplicate.variants[0].prices[0], id: 'duplicate' });
    const inactiveBarcode = product(); inactiveBarcode.variants[0].barcodes[0].is_active = false;
    for (const p of [dated, duplicate, inactiveBarcode, { ...product(), structure_type: 'variable' as const }]) expect(withSimplePrice(p, ids.list, '2')).toBeNull();
  });
  it('accepts only an opening receipt configured to post accounting without unsupported dimensions', () => {
    expect(openingType([transactionType()])).toBeDefined();
    for (const changes of [{ requires_accounting: false }, { accounting_document_type_id: null }, { requires_counterparty: true }, { is_system: true }, { is_active: false }, { requires_cost_center: true }]) {
      expect(openingType([{ ...transactionType(), ...changes }])).toBeUndefined();
    }
  });
  it('validates actual dates and positive opening quantities', () => {
    const input = { productId: ids.product, warehouseId: ids.warehouse, date: '2026-10-21', quantity: '۲٫۵', unitCost: '۱٬۰۰۰', description: '' };
    expect(openingInput.parse(input)).toMatchObject({ quantity: '2.5', unitCost: '1000' });
    expect(openingInput.safeParse({ ...input, date: '2026-02-30' }).success).toBe(false);
    expect(openingInput.safeParse({ ...input, quantity: '0.0000' }).success).toBe(false);
  });
  it('bounds pagination and uses only supported search fields', () => {
    expect(retailListQuery({ page: '-1', by: 'sql' })).toMatchObject({ page: 1, by: 'name' });
    expect(retailListQuery({ page: '2', by: 'barcode' })).toMatchObject({ page: 2, by: 'barcode' });
  });
});
