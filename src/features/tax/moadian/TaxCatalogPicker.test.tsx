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

  await act(async () => { fireEvent.keyDown(screen.getByLabelText('شناسه مالیاتی کالا'), { key: 'Enter' }); });
  expect(screen.getByText('شیر پرچرب')).toBeTruthy();
  expect(mocks.search).toHaveBeenNthCalledWith(1, 'tenant-a', 'شیر', 50, 0);

  fireEvent.change(screen.getByLabelText('شناسه مالیاتی کالا'), { target: { value: 'روغن' } });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'نمایش نتایج بیشتر' })); });
  expect(screen.getByText('شیر کم چرب')).toBeTruthy();
  expect(mocks.search).toHaveBeenNthCalledWith(2, 'tenant-a', 'شیر', 50, 50);
  expect(screen.queryByRole('button', { name: 'نمایش نتایج بیشتر' })).toBeNull();
});

it.each(['2720000002221', '۲۷۲۰۰۰۰۰۰۲۲۲۱'])('identifies the submitted code in an empty search for %s', async (code) => {
  mocks.search.mockResolvedValueOnce({ status: 'success', data: { items: [], has_more: false, next_offset: 0 } });
  render(<TaxCatalogPicker tenantId="tenant-a" productName="" unitName="" value={{ item: null, code: '', unitCode: '' }} onChange={vi.fn()} />);
  await act(async () => { fireEvent.change(screen.getByLabelText('شناسه مالیاتی کالا'), { target: { value: code } }); });
  expect(mocks.search).toHaveBeenCalledWith('tenant-a', '2720000002221', 50, 0);
  expect(screen.getByRole('status').textContent).toContain(`برای شناسهٔ 2720000002221 در کاتالوگ فعلی رکار نتیجه‌ای پیدا نشد.`);
});

it('searches a pasted RTL identifier and lets the user choose the exact result', async () => {
  const soda = item('2720000002221', 'نوشابه');
  const onChange = vi.fn();
  mocks.search.mockResolvedValueOnce({ status: 'success', data: { items: [soda], has_more: false, next_offset: 1 } });
  render(<TaxCatalogPicker tenantId="tenant-a" productName="" unitName="" value={{ item: null, code: '', unitCode: '' }} onChange={onChange} />);
  const field = screen.getByLabelText('شناسه مالیاتی کالا');
  fireEvent.change(field, { target: { value: '۲۷۲۰۰۰' } });
  expect(mocks.search).not.toHaveBeenCalled();
  await act(async () => { fireEvent.change(field, { target: { value: '\u200f۲۷۲۰۰۰۰۰۰۲۲۲۱\u200e' } }); });
  expect(mocks.search).toHaveBeenCalledWith('tenant-a', soda.code, 50, 0);
  fireEvent.click(screen.getByRole('button', { name: /نوشابه/ }));
  expect(onChange).toHaveBeenCalledWith({ item: soda, code: soda.code, unitCode: '' });
});

it('keeps a manually entered complete identifier available for saving after an empty lookup', async () => {
 mocks.search.mockResolvedValue({status:'success',data:{items:[],has_more:false,next_offset:0}});
 const onChange=vi.fn();
 render(<TaxCatalogPicker tenantId="tenant-a" productName="" unitName="عدد" value={{item:null,code:'',unitCode:'1627'}} onChange={onChange}/>);
 await act(async()=>{fireEvent.change(screen.getByLabelText('شناسه مالیاتی کالا'),{target:{value:'۲۷۲۰۰۰۰۰۰۲۲۲۱'}});});
 expect(onChange).toHaveBeenCalledWith({item:null,code:'2720000002221',unitCode:'1627'});
 expect(screen.getByRole('status').textContent).toContain('قابل ذخیره است');
});
it('does not retain an old mapping when the replacement identifier is incomplete', () => {
 const onChange=vi.fn();
 render(<TaxCatalogPicker tenantId="tenant-a" productName="" unitName="عدد" value={{item:item('2720000002221','قبلی'),code:'2720000002221',unitCode:'1627'}} onChange={onChange}/>);
 fireEvent.change(screen.getByLabelText('شناسه مالیاتی کالا'),{target:{value:'123456789012'}});
 expect(onChange).toHaveBeenCalledWith({item:null,code:'',unitCode:'1627'});
});
