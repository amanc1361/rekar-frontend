import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ create: vi.fn(), push: vi.fn(), refresh: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push, refresh: mocks.refresh, replace: vi.fn() }) }));
vi.mock('./actions', () => ({
  createProductAction: mocks.create,
  updateProductAction: vi.fn(),
  deleteProductAction: vi.fn(),
  createUnitAction: vi.fn(),
  generateVariantsAction: vi.fn(),
  saveAttributeAction: vi.fn(),
}));
vi.mock('@/features/tax/moadian/actions', () => ({ itemCodesAction: vi.fn(), unitCodesAction: vi.fn(), setProductTaxMappingAction: vi.fn() }));
vi.mock('@/features/tax/moadian/TaxCatalogPicker', () => ({ TaxCatalogPicker: () => null }));
vi.mock('@/features/inventory/components/ProductGalleryPanel', () => ({ ProductGalleryPanel: () => null }));

import { ProductEditor } from './ProductEditor';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.create.mockResolvedValue({ status: 'success', data: { id: 'product', variants: [] } });
});
afterEach(cleanup);

it('creates the expiration date receipt specification when its product checkbox is selected', async () => {
  render(<ProductEditor tenantId="tenant" units={[{ id: 'unit', name: 'عدد', group: 'count', is_active: true }]}
    categories={[]} taxProfiles={[]} priceLists={[]} attributes={[]} nextCode="P1" />);

  fireEvent.change(screen.getByLabelText(/نام کالا/), { target: { value: 'کالای تاریخ‌دار' } });
  fireEvent.click(screen.getByRole('checkbox', { name: /ثبت تاریخ مصرف در فاکتور خرید/ }));
  fireEvent.click(screen.getByRole('button', { name: 'ثبت کالا' }));

  await waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
  expect(mocks.create.mock.calls[0][1].specification_definitions).toContainEqual({
    id: 'builtin-expiration-date', label: 'تاریخ مصرف', kind: 'date', scope: 'receipt', unit: '', required: false, options: [],
  });
});
