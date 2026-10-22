import { beforeEach, expect, it, vi } from 'vitest';
import { ApiError, NetworkError } from '@/lib/api';
import { ids } from './catalog.fixtures';
const mocks = vi.hoisted(() => ({ guard: vi.fn(), area: vi.fn(), post: vi.fn(), revalidate: vi.fn(), parties: vi.fn(), goods: vi.fn(), treasuryParties: vi.fn() }));
vi.mock('./server', () => ({ requireRetailOperation: mocks.guard, requireRetailArea: mocks.area }));
vi.mock('@/lib/auth/session', () => ({ apiAuthed: mocks.post }));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));
vi.mock('@/features/store/parties/actions', () => ({ listPartiesAction: mocks.parties }));
vi.mock('@/features/store/invoices/actions', () => ({ searchInvoiceGoodsAction: mocks.goods }));
vi.mock('@/features/treasury/core/actions', () => ({ searchPartiesAction: mocks.treasuryParties }));
import { createRetailPurchaseAction, createRetailVoucherAction, searchRetailPurchaseGoodsAction } from './financial-actions';
const purchase = () => ({ clientRequestId: ids.type, fiscalYearId: ids.list, date: '2026-10-21', partyId: ids.product, warehouseId: ids.warehouse,
  supplierNumber: '', description: '', vat: false, lines: [{ variantId: ids.variant, unitId: ids.unit, quantity: '2', unitPrice: '1000' }] });
const voucher = () => ({ clientRequestId: ids.type, date: '2026-10-21', partyId: ids.product, description: '',
  lines: [{ method: 'cash' as const, accountId: ids.warehouse, amount: '100', reference: '' }] });
beforeEach(() => { vi.resetAllMocks(); mocks.guard.mockResolvedValue({}); mocks.post.mockResolvedValue({ id: ids.product }); });

it('guards a purchase write before calling the domain endpoint', async () => {
  mocks.guard.mockRejectedValue(new Error('DENIED'));
  await expect(createRetailPurchaseAction(ids.product, purchase())).rejects.toThrow('DENIED'); expect(mocks.post).not.toHaveBeenCalled();
});
it('uses only the official purchase endpoint, never a second inventory or journal write', async () => {
  await createRetailPurchaseAction(ids.product, purchase());
  expect(mocks.post).toHaveBeenCalledTimes(1);
  expect(mocks.post).toHaveBeenCalledWith('/store/purchase-invoices', expect.objectContaining({ tenantId: ids.product, method: 'POST', body: expect.objectContaining({ client_request_id: ids.type, settlement_type: 'credit' }) }));
});
it('replays the same original fiscal year and request ID instead of replacing changed defaults', async () => {
  mocks.post.mockRejectedValueOnce(new NetworkError('lost response')).mockResolvedValueOnce({ id: ids.product });
  const input = purchase(); expect(await createRetailPurchaseAction(ids.product, input)).toMatchObject({ status: 'error', uncertain: true });
  expect((await createRetailPurchaseAction(ids.product, input)).status).toBe('success');
  expect(mocks.post.mock.calls[0]).toEqual(mocks.post.mock.calls[1]);
});
it('distinguishes an authoritative backend rejection from an uncertain network/server outcome', async () => {
  mocks.post.mockRejectedValueOnce(new ApiError('PURCHASE_INVALID', 'invalid', 422));
  expect(await createRetailPurchaseAction(ids.product, purchase())).toMatchObject({ status: 'error', uncertain: false });
  for (const error of [new NetworkError('lost'), new ApiError('INTERNAL_ERROR', 'server', 500), new ApiError('INVALID_RESPONSE', 'gateway', 400)]) {
    mocks.post.mockRejectedValueOnce(error); expect(await createRetailPurchaseAction(ids.product, purchase())).toMatchObject({ status: 'error', uncertain: true });
  }
});
it('does not mark a committed purchase failed when cache refresh throws', async () => {
  mocks.revalidate.mockImplementation(() => { throw new Error('cache'); });
  expect(await createRetailPurchaseAction(ids.product, purchase())).toEqual({ status: 'success', data: { id: ids.product } });
});
it('separates the receipt and payment permission and endpoint', async () => {
  await createRetailVoucherAction(ids.product, 'receipt', voucher());
  expect(mocks.guard).toHaveBeenLastCalledWith(ids.product, 'createReceipt'); expect(mocks.post.mock.calls[0][0]).toBe('/treasury/receipts');
  await createRetailVoucherAction(ids.product, 'payment', voucher());
  expect(mocks.guard).toHaveBeenLastCalledWith(ids.product, 'createPayment'); expect(mocks.post.mock.calls[1][0]).toBe('/treasury/payments');
});
it('rejects unsupported voucher methods before writing', async () => {
  const input = { ...voucher(), lines: [{ ...voucher().lines[0], method: 'pos' as const }] };
  expect(await createRetailVoucherAction(ids.product, 'payment', input)).toMatchObject({ status: 'error', uncertain: false }); expect(mocks.post).not.toHaveBeenCalled();
});
it('does not list batch or serial goods in the simplified purchase selector', async () => {
  mocks.goods.mockResolvedValue({ status: 'success', data: [{ tracking_type: 'none', variant_id: 'normal' }, { tracking_type: 'serial', variant_id: 'serial' }] });
  expect(await searchRetailPurchaseGoodsAction(ids.product, 'x')).toEqual({ status: 'success', data: [{ tracking_type: 'none', variant_id: 'normal' }] });
});
it('requires POS access and backend support before submitting a shift-linked voucher', async () => {
  mocks.post.mockResolvedValueOnce([]).mockResolvedValueOnce({ id: ids.product });
  const result = await createRetailVoucherAction(ids.product, 'receipt', { ...voucher(), registerShiftId: ids.type });
  expect(result.status).toBe('success'); expect(mocks.area).toHaveBeenCalledWith(ids.product, 'sales');
  expect(mocks.post.mock.calls[0]).toEqual(['/pos/cash-movement-shifts', { tenantId: ids.product }]);
  expect(mocks.post.mock.calls[1]).toEqual(['/treasury/receipts', expect.objectContaining({ body: expect.objectContaining({ register_shift_id: ids.type }) })]);
});
it('does not silently create an independent voucher on a backend missing shift support', async () => {
  mocks.post.mockRejectedValueOnce(new ApiError('NOT_FOUND', 'old backend', 404));
  expect(await createRetailVoucherAction(ids.product, 'receipt', { ...voucher(), registerShiftId: ids.type })).toMatchObject({ status: 'error', uncertain: true });
  expect(mocks.post).toHaveBeenCalledTimes(1);
});
it('can replay a shift-linked voucher even if there are no longer any open shifts', async () => {
  mocks.post.mockResolvedValueOnce([]).mockResolvedValueOnce({ id: ids.product, register_shift_id: ids.type });
  expect((await createRetailVoucherAction(ids.product, 'receipt', { ...voucher(), registerShiftId: ids.type })).status).toBe('success');
});
