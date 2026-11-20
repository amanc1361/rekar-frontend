import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TaxCatalogPicker } from './TaxCatalogPicker';

const mocks = vi.hoisted(() => ({ search: vi.fn(), units: vi.fn() }));
vi.mock('./actions', () => ({
  searchOfficialCatalogAction: mocks.search,
  officialTaxUnitsAction: mocks.units,
}));

const item = (code: string, description: string) => ({
  code, description, vat_rate: '10', taxable: true, taxable_label: 'مشمول',
  run_date: 14030101, expiration_date: null, identifier_type: 'کالا', pricing_description: '',
});

beforeEach(() => { mocks.units.mockResolvedValue({ status: 'success', data: [] }); });

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it('searches on Enter, shows 50 ranked results at a time and loads the next page', async () => {
  mocks.search
    .mockResolvedValueOnce({ status: 'success', data: { items: [item('1', 'شیر پرچرب')], has_more: true, next_offset: 50 } })
    .mockResolvedValueOnce({ status: 'success', data: { items: [item('2', 'شیر کم چرب')], has_more: false, next_offset: 100 } });

  render(<TaxCatalogPicker tenantId="tenant-a" productName="شیر" unitName="عدد"
    value={{ item: null, code: '', unitCode: '' }} onChange={vi.fn()} />);

  await act(async () => { fireEvent.keyDown(screen.getByLabelText('جست‌وجوی کاتالوگ رسمی'), { key: 'Enter' }); });
  expect(screen.getByText('شیر پرچرب')).toBeTruthy();
  expect(mocks.search).toHaveBeenNthCalledWith(1, 'tenant-a', 'شیر', 50, 0);

  fireEvent.change(screen.getByLabelText('جست‌وجوی کاتالوگ رسمی'), { target: { value: 'روغن' } });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'نمایش نتایج بیشتر' })); });
  expect(screen.getByText('شیر کم چرب')).toBeTruthy();
  expect(mocks.search).toHaveBeenNthCalledWith(2, 'tenant-a', 'شیر', 50, 50);
  expect(screen.queryByRole('button', { name: 'نمایش نتایج بیشتر' })).toBeNull();
});
