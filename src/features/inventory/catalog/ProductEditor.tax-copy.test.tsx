import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ saveTax: vi.fn(), createUnit: vi.fn(), search: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('./actions', () => ({ saveTaxProfileAction: mocks.saveTax, createUnitAction: mocks.createUnit }));
vi.mock('@/features/tax/moadian/actions', () => ({
  officialTaxUnitsAction: vi.fn(async () => ({ status: 'success', data: [{ code: 'K', name: 'کیلوگرم', active: true }] })),
  searchOfficialCatalogAction: mocks.search,
}));
vi.mock('@/features/inventory/components/ProductGalleryPanel', () => ({ ProductGalleryPanel: () => null }));
import { ProductEditor } from './ProductEditor';
import type { TaxProfile } from './types';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.search.mockResolvedValue({ status: 'success', data: { items: [{ code: '2720000002221', description: 'کالای رسمی', vat_rate: '15.5', taxable_label: 'مشمول' }], has_more: false, next_offset: 1 } });
  mocks.saveTax.mockResolvedValue({ status: 'success', data: { id: 'tax-new', title: 'مالیات بر ارزش افزوده', rate: '15.5', is_active: true } });
});
afterEach(cleanup);
const setup = (taxProfiles: TaxProfile[] = []) => render(<ProductEditor tenantId="tenant" nextCode="100" units={[
  { id: 'count', name: 'عدد', group: 'count', is_active: true },
  { id: 'weight', name: 'کیلوگرم', group: 'weight', is_active: true },
]} taxProfiles={taxProfiles} categories={[]} attributes={[]} priceLists={[]} />);
const selectItem = async () => {
  fireEvent.change(screen.getByLabelText('نام کالا', { exact: false }), { target: { value: 'جستجوی کالا' } });
  fireEvent.click(screen.getByRole('button', { name: 'جست‌وجو' }));
  fireEvent.click(await screen.findByRole('button', { name: /کالای رسمی/ }));
  fireEvent.change(screen.getByLabelText('واحد رسمی سامانه مودیان'), { target: { value: 'K' } });
};
it('copies the selected catalog fields and creates its missing VAT rate', async () => {
  setup();
  expect((screen.getByRole('button', { name: 'کپی مشخصات' }) as HTMLButtonElement).disabled).toBe(true);
  await selectItem();
  expect((screen.getByLabelText(/کد کالا/) as HTMLInputElement).value).toBe('100');
  fireEvent.click(screen.getByRole('button', { name: 'کپی مشخصات' }));
  await waitFor(() => expect((screen.getByLabelText('مالیات بر ارزش افزوده') as HTMLSelectElement).value).toBe('tax-new'));
  expect(mocks.saveTax).toHaveBeenCalledWith('tenant', null, { title: 'مالیات بر ارزش افزوده', rate: '15.5', is_default: false, is_active: true });
  expect((screen.getByLabelText(/کد کالا/) as HTMLInputElement).value).toBe('2720000002221');
  expect((screen.getByLabelText(/نام کالا/) as HTMLInputElement).value).toBe('کالای رسمی');
  expect((screen.getByLabelText(/واحد اصلی/) as HTMLSelectElement).value).toBe('weight');
  expect(mocks.createUnit).not.toHaveBeenCalled();
});
it('reuses an active VAT profile with the same numeric rate', async () => {
  setup([{ id: 'existing', title: 'نرخ موجود', rate: '15.50', is_default: false, is_active: true }]);
  await selectItem();
  fireEvent.click(screen.getByRole('button', { name: 'کپی مشخصات' }));
  await waitFor(() => expect((screen.getByLabelText('مالیات بر ارزش افزوده') as HTMLSelectElement).value).toBe('existing'));
  expect(mocks.saveTax).not.toHaveBeenCalled();
});
it('preserves product fields if automatic VAT creation fails', async () => {
  setup();
  mocks.saveTax.mockResolvedValue({ status: 'error', message: 'خطای ساخت مالیات' });
  await selectItem();
  fireEvent.click(screen.getByRole('button', { name: 'کپی مشخصات' }));
  await screen.findByText('خطای ساخت مالیات');
  expect((screen.getByLabelText(/کد کالا/) as HTMLInputElement).value).toBe('100');
  expect((screen.getByLabelText(/نام کالا/) as HTMLInputElement).value).toBe('جستجوی کالا');
});
it('reflects name changes in the search input even after a catalog selection', async () => {
  setup();
  await selectItem();
  fireEvent.change(screen.getByLabelText(/نام کالا/), { target: { value: 'نام جدید' } });
  expect((screen.getByLabelText('شناسه مالیاتی کالا') as HTMLInputElement).value).toBe('نام جدید');
});
it('places the tax row before the description in keyboard order', () => {
  const { container } = setup();
  const ids = [...container.querySelectorAll('input[id],select[id]')].map((el) => el.id);
  expect(ids.slice(0, 9)).toEqual(['p_code', 'p_name', 'product_base_unit', 'p_type', 'p_cat', 'tax_catalog_search', 'tax_official_unit', 'p_desc', 'p_tax']);
});

it('creates a distinct title when another VAT rate already uses the base title', async () => {
  setup([{ id: 'tax-10', title: 'مالیات بر ارزش افزوده', rate: '10', is_default: false, is_active: true }]);
  await selectItem();
  fireEvent.click(screen.getByRole('button', { name: 'کپی مشخصات' }));
  await waitFor(() => expect(mocks.saveTax).toHaveBeenCalledWith('tenant', null, {
    title: 'مالیات بر ارزش افزوده ۱۵.۵٪', rate: '15.5', is_default: false, is_active: true,
  }));
});
