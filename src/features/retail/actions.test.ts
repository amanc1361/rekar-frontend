import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ids, product, transactionType } from './catalog.fixtures';
const mocks = vi.hoisted(() => ({
  guard: vi.fn(), revalidate: vi.fn(), getProduct: vi.fn(), createProduct: vi.fn(), updateProduct: vi.fn(), units: vi.fn(), lists: vi.fn(), taxes: vi.fn(),
  createParty: vi.fn(), createTx: vi.fn(), getTx: vi.fn(), finalize: vi.fn(), types: vi.fn(), fiscalYear: vi.fn(), warehouses: vi.fn(),
}));
vi.mock('./server', () => ({ requireRetailOperation: mocks.guard }));
vi.mock('next/cache', () => ({ revalidatePath: mocks.revalidate }));
vi.mock('@/features/inventory/catalog/actions', () => ({ getProductDetailAction: mocks.getProduct, createProductAction: mocks.createProduct, updateProductAction: mocks.updateProduct,
  listUnitsAction: mocks.units, listPriceListsAction: mocks.lists, listTaxProfilesAction: mocks.taxes }));
vi.mock('@/features/store/parties/actions', () => ({ createPartyAction: mocks.createParty }));
vi.mock('@/features/inventory/transactions/actions', () => ({ createTransactionAction: mocks.createTx, finalizeTransactionAction: mocks.finalize, getTransactionAction: mocks.getTx, listTransactionTypesAction: mocks.types }));
vi.mock('@/features/accounting/actions', () => ({ getActiveFiscalYearAction: mocks.fiscalYear }));
vi.mock('@/features/inventory/actions/warehouses', () => ({ listWarehousesAction: mocks.warehouses }));
import { createRetailCustomerAction, createRetailOpeningAction, createRetailProductAction, finalizeRetailOpeningAction, updateRetailPriceAction } from './actions';

const ok = <T,>(data: T) => ({ status: 'success' as const, data });
const opening = { productId: ids.product, warehouseId: ids.warehouse, date: '2026-10-21', quantity: '5', unitCost: '1000', description: 'initial' };
const newProduct = { code: '101', name: 'کالا', unitId: ids.unit, barcode: '00012', priceListId: ids.list, price: '1000', taxProfileId: '' };
beforeEach(() => {
  vi.resetAllMocks(); mocks.guard.mockResolvedValue({});
  mocks.units.mockResolvedValue(ok([{ id: ids.unit, is_active: true }]));
  mocks.lists.mockResolvedValue(ok([{ id: ids.list, is_active: true, currency_code: 'IRR', base_price_list_id: null }]));
  mocks.taxes.mockResolvedValue(ok([])); mocks.getProduct.mockResolvedValue(ok(product()));
  mocks.createProduct.mockResolvedValue(ok(product())); mocks.updateProduct.mockResolvedValue(ok(product()));
  mocks.createParty.mockResolvedValue(ok({ id: 'party', accounting_detail_id: 'official-linked-detail' }));
  mocks.warehouses.mockResolvedValue(ok([{ id: ids.warehouse, is_active: true }])); mocks.types.mockResolvedValue(ok([transactionType()]));
  mocks.fiscalYear.mockResolvedValue(ok({ id: 'year', status: 'open', start_date: '2026-03-21', end_date: '2027-03-20' }));
  mocks.createTx.mockResolvedValue(ok({ id: ids.type, status: 'draft' }));
  mocks.getTx.mockResolvedValue(ok({ id: ids.type, type_code: 'INV_R_OPENING', transaction_type_id: ids.type, direction: 'receipt', status: 'draft' }));
  mocks.finalize.mockResolvedValue(ok({ id: ids.type, status: 'finalized', voucher_id: 'voucher' }));
});
describe('retail writes use official domain services', () => {
  it('checks the operation guard before any customer write', async () => {
    mocks.guard.mockRejectedValue(new Error('DENIED'));
    await expect(createRetailCustomerAction(ids.product, { name: 'x', mobile: '', address: '' })).rejects.toThrow('DENIED');
    expect(mocks.createParty).not.toHaveBeenCalled();
  });
  it('uses the shared party service to create the linked customer without a separate accounting write', async () => {
    const result = await createRetailCustomerAction(ids.product, { name: 'مشتری', mobile: '۰۹۱۲۱۲۳۴۵۶۷', address: '' });
    expect(mocks.createParty).toHaveBeenCalledWith(ids.product, expect.objectContaining({ party_type: 'buyer_seller', opening_amount: '0', mobile: '09121234567' }));
    expect(result).toEqual(ok({ id: 'party', accounting_detail_id: 'official-linked-detail' }));
    expect(mocks.revalidate).toHaveBeenCalledWith(`/retail/${ids.product}`, 'layout');
  });
  it('creates product, barcode and price together in the official catalog request', async () => {
    await createRetailProductAction(ids.product, newProduct);
    expect(mocks.createProduct).toHaveBeenCalledWith(ids.product, expect.objectContaining({ barcodes: [{ barcode: '00012', unit_id: null, is_primary: true }], prices: [expect.objectContaining({ price: '1000' })] }));
    expect(mocks.createTx).not.toHaveBeenCalled();
  });
  it('rejects a foreign-currency price list and does not save a fabricated default', async () => {
    mocks.lists.mockResolvedValue(ok([{ id: ids.list, is_active: true, currency_code: 'USD' }]));
    expect((await createRetailProductAction(ids.product, newProduct)).status).toBe('error');
    expect(mocks.createProduct).not.toHaveBeenCalled();
  });
  it('preserves current product data on a price update', async () => {
    await updateRetailPriceAction(ids.product, ids.product, { priceListId: ids.list, price: '۲۵۰۰' });
    expect(mocks.updateProduct).toHaveBeenCalledWith(ids.product, ids.product, expect.objectContaining({ sku: 'keep-sku', description: 'keep me', prices: [expect.objectContaining({ price_list_id: 'other-list' }), expect.objectContaining({ price: '2500' })] }));
  });
  it('creates one draft and never finalizes automatically', async () => {
    const result = await createRetailOpeningAction(ids.product, opening);
    expect(result.status).toBe('success'); expect(mocks.createTx).toHaveBeenCalledTimes(1);
    expect(mocks.createTx).toHaveBeenCalledWith(ids.product, expect.objectContaining({ transaction_type_id: ids.type, fiscal_year_id: 'year', lines: [expect.objectContaining({ variant_id: ids.variant, quantity: '5', unit_cost: '1000' })] }));
    expect(mocks.finalize).not.toHaveBeenCalled();
  });
  it('blocks opening stock without an accounting-connected operation type', async () => {
    mocks.types.mockResolvedValue(ok([{ ...transactionType(), requires_accounting: false }]));
    expect((await createRetailOpeningAction(ids.product, opening)).status).toBe('error');
    expect(mocks.createTx).not.toHaveBeenCalled();
  });
  it('blocks opening stock outside the open fiscal year', async () => {
    expect((await createRetailOpeningAction(ids.product, { ...opening, date: '2025-01-01' })).status).toBe('error');
    expect(mocks.createTx).not.toHaveBeenCalled();
  });
  it('retries finalization on the existing document and exposes accounting errors', async () => {
    mocks.finalize.mockResolvedValue({ status: 'error', message: 'قالب حسابداری آماده نیست' });
    const result = await finalizeRetailOpeningAction(ids.product, ids.type);
    expect(result).toEqual({ status: 'error', message: 'قالب حسابداری آماده نیست' });
    expect(mocks.finalize).toHaveBeenCalledWith(ids.product, ids.type); expect(mocks.createTx).not.toHaveBeenCalled();
    expect(mocks.revalidate).not.toHaveBeenCalled();
  });
  it('does not finalize an already finalized document again', async () => {
    mocks.getTx.mockResolvedValue(ok({ type_code: 'INV_R_OPENING', direction: 'receipt', status: 'finalized' }));
    expect((await finalizeRetailOpeningAction(ids.product, ids.type)).status).toBe('success');
    expect(mocks.finalize).not.toHaveBeenCalled(); expect(mocks.createTx).not.toHaveBeenCalled();
  });
  it('never applies the opening confirmation operation to another receipt type', async () => {
    mocks.getTx.mockResolvedValue(ok({ type_code: 'INV_R_OTHER', direction: 'receipt', status: 'draft' }));
    expect((await finalizeRetailOpeningAction(ids.product, ids.type)).status).toBe('error');
    expect(mocks.finalize).not.toHaveBeenCalled();
  });
});
