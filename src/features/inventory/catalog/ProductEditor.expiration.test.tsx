import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ create: vi.fn(), push: vi.fn(), refresh: vi.fn(), nextCode: vi.fn(), saveTax: vi.fn(), itemCodes: vi.fn(), unitCodes: vi.fn() }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push, refresh: mocks.refresh, replace: vi.fn() }) }));
vi.mock('./actions', () => ({
  createProductAction: mocks.create,
  nextProductCodeAction: mocks.nextCode,
  saveTaxProfileAction: mocks.saveTax,
  updateProductAction: vi.fn(),
  deleteProductAction: vi.fn(),
  createUnitAction: vi.fn(),
  generateVariantsAction: vi.fn(),
  saveAttributeAction: vi.fn(),
}));
vi.mock('@/features/tax/moadian/actions', () => ({ itemCodesAction: mocks.itemCodes, unitCodesAction: mocks.unitCodes, setProductTaxMappingAction: vi.fn() }));
vi.mock('@/features/tax/moadian/TaxCatalogPicker', () => ({ TaxCatalogPicker: ({ value }: { value: { unitCode: string } }) => <output aria-label="کد واحد ذخیره‌شده">{value.unitCode}</output> }));
vi.mock('@/features/inventory/components/ProductGalleryPanel', () => ({ ProductGalleryPanel: () => null }));

import { ProductEditor } from './ProductEditor';
import type { ProductDetail } from './types';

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

const renderNew = () => render(<ProductEditor tenantId="tenant" units={[{ id: 'unit', name: 'عدد', group: 'count', is_active: true }]}
  categories={[]} taxProfiles={[]} priceLists={[]} attributes={[]} nextCode="100" />);

it('saves and resets for another product with a fresh code, then saves the second product', async () => {
  mocks.nextCode.mockResolvedValue('101');
  renderNew();
  fireEvent.change(screen.getByLabelText(/نام کالا/), { target: { value: 'کالای اول' } });
  fireEvent.click(screen.getByRole('button', { name: 'ثبت و جدید' }));
  await waitFor(() => expect((screen.getByLabelText(/نام کالا/) as HTMLInputElement).value).toBe(''));
  expect((screen.getByLabelText(/کد کالا/) as HTMLInputElement).value).toBe('101');
  expect(mocks.push).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText(/نام کالا/), { target: { value: 'کالای دوم' } });
  fireEvent.click(screen.getByRole('button', { name: 'ثبت کالا' }));
  await waitFor(() => expect(mocks.create).toHaveBeenCalledTimes(2));
  expect(mocks.create.mock.calls[1][1]).toMatchObject({ code: '101', name: 'کالای دوم' });
});

it('preserves the form when save and new fails', async () => {
  mocks.create.mockResolvedValue({ status: 'error', message: 'خطای ثبت' });
  renderNew();
  fireEvent.change(screen.getByLabelText(/نام کالا/), { target: { value: 'کالای اول' } });
  fireEvent.click(screen.getByRole('button', { name: 'ثبت و جدید' }));
  await screen.findByText('خطای ثبت');
  expect((screen.getByLabelText(/نام کالا/) as HTMLInputElement).value).toBe('کالای اول');
  expect(mocks.nextCode).not.toHaveBeenCalled();
});

it('creates and selects a custom Persian decimal VAT rate and submits its ID', async () => {
  mocks.saveTax.mockResolvedValue({ status: 'success', data: { id: 'tax-15', title: 'نرخ ویژه', rate: '15.5', is_default: false, is_active: true } });
  renderNew();
  fireEvent.click(screen.getByRole('button', { name: 'افزودن نرخ مالیات' }));
  fireEvent.change(screen.getByLabelText('عنوان نرخ مالیات'), { target: { value: 'نرخ ویژه' } });
  fireEvent.change(screen.getByLabelText('نرخ مالیات (درصد)'), { target: { value: '۱۵٫۵' } });
  fireEvent.click(screen.getByRole('button', { name: 'ثبت نرخ مالیات' }));
  await waitFor(() => expect((screen.getByLabelText('مالیات بر ارزش افزوده') as HTMLInputElement).value).toBe('tax-15'));
  expect(mocks.saveTax).toHaveBeenCalledWith('tenant', null, { title: 'نرخ ویژه', rate: '15.5', is_default: false, is_active: true });
  fireEvent.change(screen.getByLabelText(/نام کالا/), { target: { value: 'کالای ویژه' } });
  fireEvent.click(screen.getByRole('button', { name: 'ثبت کالا' }));
  await waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
  expect(mocks.create.mock.calls[0][1].tax_profile_id).toBe('tax-15');
});

it('loads only the edited product official unit override despite a shared internal unit name', async () => {
  mocks.itemCodes.mockResolvedValue({ status: 'success', data: { 'goods:first': '2902437800063' } });
  mocks.unitCodes.mockResolvedValue({ status: 'success', data: { 'عدد': '1627', 'goods:first:عدد': '1613', 'goods:second:عدد': '1612' } });
  const product = { id: 'product', code: 'P1', name: 'اول', description: '', base_unit_id: 'unit', structure_type: 'simple', tracking_type: 'none',
    product_type: 'goods', reorder_point: '0', tax_profile_id: null, is_active: true, category_id: null, units: [], attributes: [],
    variants: [{ id: 'first', is_default: true, is_active: true, values: [], barcodes: [], prices: [] }], specification_definitions: [], specification_values: {},
  } as unknown as ProductDetail;
  render(<ProductEditor tenantId="tenant" product={product} units={[{ id: 'unit', name: 'عدد', group: 'count', is_active: true }]}
    categories={[]} taxProfiles={[]} priceLists={[]} attributes={[]} />);
  await waitFor(() => expect(screen.getByLabelText('کد واحد ذخیره‌شده').textContent).toBe('1613'));
});
