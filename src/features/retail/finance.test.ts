import { describe, expect, it } from 'vitest';
import { allowedVoucherMethods, financeDate, purchaseBody, purchaseSchema, voucherBody, voucherSchema } from './finance';
import { ids } from './catalog.fixtures';

export const purchase = () => ({ clientRequestId: ids.type, fiscalYearId: ids.list, date: '2026-10-21', partyId: ids.product, warehouseId: ids.warehouse,
  supplierNumber: 'S-1', description: 'خرید', vat: true, lines: [{ variantId: ids.variant, unitId: ids.unit, quantity: '۲٫۵', unitPrice: '۱۲٬۰۰۰٫۱۲۳۴' }] });
export const voucher = () => ({ clientRequestId: ids.type, date: '2026-10-21', partyId: ids.product, description: 'پرداخت',
  lines: [{ method: 'cash' as const, accountId: ids.warehouse, amount: '۱٬۰۰۰٫۲۵', reference: 'REF-1' }] });

describe('retail purchase and cash movement contracts', () => {
  it('creates a credit purchase with exact amounts, one official stock flow and the stable request ID', () => {
    expect(purchaseBody(purchaseSchema.parse(purchase()))).toMatchObject({ client_request_id: ids.type, settlement_type: 'credit', fiscal_year_id: ids.list,
      vat_enabled: true, supplier_invoice_number: 'S-1', lines: [{ variant_id: ids.variant, unit_id: ids.unit, warehouse_id: ids.warehouse, quantity: '2.5', unit_price: '12000.1234' }] });
  });
  it('keeps purchase creation separate from treasury settlement', () => {
    const body = purchaseBody(purchaseSchema.parse(purchase()));
    expect(body).not.toHaveProperty('payment'); expect(body.charges).toEqual([]);
    const cash = voucherBody(voucherSchema.parse(voucher()));
    expect(cash).toMatchObject({ client_request_id: ids.type, lines: [{ amount: '1000.25', reference: 'REF-1' }] });
    expect(cash).not.toHaveProperty('invoice_id');
  });
  it('allocates the exact sum of multi-method voucher lines without floating point rounding', () => {
    const input = { ...voucher(), allocationInvoiceId: ids.list, lines: [
      { ...voucher().lines[0], amount: '90071992547409.91' },
      { ...voucher().lines[0], method: 'pos' as const, amount: '0.09' },
    ] };
    expect(voucherBody(voucherSchema.parse(input)).allocations).toEqual([{ invoice_id: ids.list, amount: '90071992547410' }]);
  });
  it.each(['-1', '0', '0.00', 'Infinity', '1e4', '12.345'])('rejects invalid cash amounts %s', (amount) => {
    const input = voucher(); input.lines[0].amount = amount; expect(voucherSchema.safeParse(input).success).toBe(false);
  });
  it('requires a real date, a request ID and at least one purchase line', () => {
    expect(financeDate.safeParse('2026-02-30').success).toBe(false);
    expect(purchaseSchema.safeParse({ ...purchase(), lines: [] }).success).toBe(false);
    expect(purchaseSchema.safeParse({ ...purchase(), clientRequestId: '' }).success).toBe(false);
  });
  it('does not allow receipt-only bank methods on payments or payment-only methods on receipts', () => {
    const data = voucherSchema.parse(voucher());
    expect(allowedVoucherMethods('receipt', { ...data, lines: [{ ...data.lines[0], method: 'bank' }] })).toBe(false);
    expect(allowedVoucherMethods('payment', { ...data, lines: [{ ...data.lines[0], method: 'pos' }] })).toBe(false);
    expect(allowedVoucherMethods('payment', data)).toBe(true);
  });
  it('keeps existing unlinked drafts valid and includes a shift only when explicitly selected', () => {
    expect(voucherBody(voucherSchema.parse(voucher()))).not.toHaveProperty('register_shift_id');
    expect(voucherBody(voucherSchema.parse({ ...voucher(), registerShiftId: ids.type }))).toHaveProperty('register_shift_id', ids.type);
  });
  it('requires a cash component to connect a voucher to a drawer shift', () => {
    const input = voucher();
    expect(voucherSchema.safeParse({ ...input, registerShiftId: ids.type, lines: [{ ...input.lines[0], method: 'pos' }] }).success).toBe(false);
  });
});
