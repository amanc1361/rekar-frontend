import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { FiscalYearAccounting } from '@/types/api';
import type { Invoice, InvoiceKind } from './types';
const mocks = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn(), create: vi.fn(), update: vi.fn(), upload: vi.fn(), serviceCreate: vi.fn(), serviceList: vi.fn(), parties: vi.fn(), goodsSearch: vi.fn(), retail: false }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }) }));
vi.mock('@/features/store/workspace', () => ({ useStorePath: () => (s: string) => `/store/${s}`, useRetailWorkspace: () => mocks.retail }));
vi.mock('@/features/customfields/components', () => ({ CustomFieldsInputs: () => null, useCustomFields: () => ({ defs: [], vals: {}, setVal: vi.fn(), save: async () => ({ status: 'success' }) }) }));
vi.mock('@/features/accounting/components/JalaliCalender', () => ({ JalaliDateInput: ({ id, value, onChange, ...props }: { id?: string; value: string; onChange: (s: string) => void; 'aria-label'?: string }) => <input id={id} aria-label={props['aria-label']} value={value} onChange={(e) => onChange(e.target.value)} /> }));
vi.mock('@/features/store/parties/actions', () => ({ listPartiesAction: mocks.parties }));
vi.mock('@/features/store/services/actions', () => ({ listServicesAction: mocks.serviceList, createServiceAction: mocks.serviceCreate }));
vi.mock('./actions', () => ({ createInvoiceAction: mocks.create, updateInvoiceAction: mocks.update, uploadInvoiceAttachmentAction: mocks.upload,
  deleteInvoiceAttachmentAction: vi.fn(), invoicePartyInfoAction: async () => ({ status: 'error' }), invoiceStockLevelsAction: vi.fn(), invoiceBarcodeAction: vi.fn(), searchInvoiceGoodsAction: mocks.goodsSearch }));
import { InvoiceForm } from './InvoiceForm';
import { PermissionsProvider } from '@/features/rbac/hooks/PermissionsContext';
const fy = { id: 'fy', name: '1405', start_date: '2026-03-21', end_date: '2027-03-20', status: 'open' } as FiscalYearAccounting;
const serviceInvoice = { id: 'source', party_id: 'party', party_name: 'طرف حساب', settlement_type: 'credit', lines: [
  { line_type: 'service', service_id: 'service', variant_id: null, warehouse_id: null, unit_id: null,
    quantity: '2', unit_price: '1000', discount_percent: '0', discount_amount: '0', description: '', item_name: 'نصب', item_code: '1', unit_name: 'مورد', vat_rate: '0' },
], charges: [], description: '', vat_enabled: false } as unknown as Invoice;
function form(kind: InvoiceKind = 'purchase', copyFrom?: Invoice, warehouses: { id: string; name: string; is_default?: boolean }[] = []) {
  return render(<PermissionsProvider permissions={["store:service:create"]}><InvoiceForm kind={kind} tenantId="tenant" fiscalYear={fy} warehouses={warehouses} defaultVatRate="0" nextNumber={1} copyFrom={copyFrom} /></PermissionsProvider>);
}
beforeEach(() => { vi.clearAllMocks(); mocks.retail = false; mocks.parties.mockResolvedValue({ status: 'success', data: { items: [{ id: 'party', name: 'مشتری آزمایشی', code: '1' }] } }); mocks.serviceList.mockResolvedValue({ items: [], total: 0 }); mocks.goodsSearch.mockResolvedValue({ status: 'success', data: [] }); mocks.create.mockResolvedValue({ status: 'success', data: { id: 'saved', invoice_number: 7, final_amount: '2000' } }); mocks.update.mockResolvedValue({ status: 'success', data: { id: 'saved', invoice_number: 7, final_amount: '2000' } }); });
afterEach(cleanup);
it('focuses party first and leaves new quantities empty', async () => {
  form();
  expect(document.activeElement).toBe(screen.getByRole('combobox', { name: 'طرف حساب' }));
  expect((screen.getByLabelText('مقدار') as HTMLInputElement).value).toBe('');
});
it.each(['purchase', 'sale'] as const)('saves a %s invoice with services and no goods or warehouse', async (kind) => {
  form(kind, serviceInvoice);
  fireEvent.change(screen.getByLabelText('مقدار'), { target: { value: '۲' } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
  const body = mocks.create.mock.calls[0][2];
  expect(body.lines).toHaveLength(1);
  expect(body.lines[0]).toMatchObject({ line_type: 'service', service_id: 'service', warehouse_id: null, unit_id: null, variant_id: null, quantity: '2' });
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith(`/store/invoices/${kind}/saved`));
});
it('shows the sale unit price in words only in the tooltip', () => {
  const { container } = form('sale', serviceInvoice);
  expect(screen.queryByText(/فی به حروف/)).toBeNull();
  fireEvent.focus(container.querySelector('[data-grid-col="4"] input')!);
  expect(screen.getByRole('tooltip').textContent).toBe('یک هزار ریال');
});
it('shows the purchase unit price in Persian words directly below the price input', () => {
  form('purchase', serviceInvoice);
  const words = screen.getByText(/یک هزار ریال/);
  expect(words.textContent).toContain('فی به حروف:');
  expect(words.className).toContain('whitespace-nowrap');
  expect(words.closest('tr')?.previousElementSibling?.querySelector('[data-grid-col="4"] input')).toBeTruthy();
});
it('keeps attachment failure visible and retries the same invoice without creating a duplicate', async () => {
  mocks.upload.mockResolvedValueOnce({ status: 'error', message: 'خطای فضای فایل' }).mockResolvedValueOnce({ status: 'success', data: { attachment_name: 'invoice.pdf' } });
  const { container } = form('purchase', serviceInvoice);
  fireEvent.change(container.querySelector('input[type=file]')!, { target: { files: [new File(['%PDF-1.4'], 'invoice.pdf', { type: 'application/pdf' })] } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await screen.findAllByText(/پیوست بارگذاری نشد/);
  expect(mocks.push).not.toHaveBeenCalled();
  expect(mocks.create).toHaveBeenCalledOnce();
  await waitFor(() => expect((screen.getByRole('button', { name: 'ذخیره' }) as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.update).toHaveBeenCalledWith('purchase', 'tenant', 'saved', expect.any(Object)));
  await waitFor(() => expect(mocks.push).toHaveBeenCalledOnce());
  expect(mocks.upload).toHaveBeenCalledTimes(2);
});

it.each(['purchase', 'sale'] as const)('creates and selects a new service from an empty %s form without any goods', async (kind) => {
  mocks.serviceCreate.mockResolvedValue({ status: 'success', data: { id: 'new-service', code: '1', description: 'نصب آزمایشی', unit: 'مورد', unit_price: '0', is_active: true } });
  form(kind);
  fireEvent.mouseDown(await screen.findByRole('option', { name: /مشتری آزمایشی/ }));
  fireEvent.change(screen.getByLabelText('نوع ردیف'), { target: { value: 'service' } });
  fireEvent.click(screen.getByRole('button', { name: 'تعریف خدمت جدید' }));
  fireEvent.change(screen.getByLabelText('شرح خدمت جدید'), { target: { value: 'نصب آزمایشی' } });
  fireEvent.click(screen.getByRole('button', { name: 'ثبت و انتخاب خدمت' }));
  await waitFor(() => expect((screen.getByRole('combobox', { name: 'خدمت' }) as HTMLInputElement).value).toBe('نصب آزمایشی'));
  fireEvent.change(screen.getByLabelText('مقدار'), { target: { value: '2' } });
  const priceCell = screen.getByLabelText('مقدار').closest('tr')!.querySelector('[data-grid-col="4"] input')!;
  fireEvent.input(priceCell, { target: { value: '1000' } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
  expect(mocks.create.mock.calls[0][2].lines[0]).toMatchObject({ line_type: 'service', service_id: 'new-service', quantity: '2', unit_price: '1000', variant_id: null, warehouse_id: null, unit_id: null });
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith(`/store/invoices/${kind}/saved`));
});
it('shows server-action transport failures beside save and lets the user retry', async () => {
  mocks.create.mockRejectedValueOnce(new Error('ارتباط قطع شد'));
  form('purchase', serviceInvoice);
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await screen.findAllByText(/ارتباط قطع شد/);
  expect(screen.getByRole('button', { name: 'ذخیره' }).closest('aside')!.textContent).toContain('ارتباط قطع شد');
  expect(mocks.push).not.toHaveBeenCalled();
  await waitFor(() => expect((screen.getByRole('button', { name: 'ذخیره' }) as HTMLButtonElement).disabled).toBe(false));
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.push).toHaveBeenCalledOnce());
});
it('explains a missing service selection beside save instead of silently skipping the row', async () => {
  form('sale');
  fireEvent.mouseDown(await screen.findByRole('option', { name: /مشتری آزمایشی/ }));
  fireEvent.change(screen.getByLabelText('نوع ردیف'), { target: { value: 'service' } });
  fireEvent.change(screen.getByLabelText('مقدار'), { target: { value: '2' } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await screen.findAllByText(/خدمت را از فهرست انتخاب کنید/);
  expect(screen.getByRole('button', { name: 'ذخیره' }).closest('aside')!.textContent).toContain('خدمت را از فهرست انتخاب کنید');
  expect(mocks.create).not.toHaveBeenCalled();
});
it('keeps a failed service creation open and does not register an invoice', async () => {
  mocks.serviceCreate.mockResolvedValue({ status: 'error', message: 'اجازه تعریف خدمت ندارید' });
  form();
  fireEvent.change(screen.getByLabelText('نوع ردیف'), { target: { value: 'service' } });
  fireEvent.click(screen.getByRole('button', { name: 'تعریف خدمت جدید' }));
  fireEvent.change(screen.getByLabelText('شرح خدمت جدید'), { target: { value: 'نصب' } });
  fireEvent.click(screen.getByRole('button', { name: 'ثبت و انتخاب خدمت' }));
  await screen.findByText('اجازه تعریف خدمت ندارید');
  expect((screen.getByLabelText('شرح خدمت جدید') as HTMLInputElement).value).toBe('نصب');
  expect(mocks.create).not.toHaveBeenCalled();
});
it('selects an existing service from server search and saves it without a goods row', async () => {
  mocks.serviceList.mockResolvedValue({ items: [{ id: 'existing-service', code: '9', description: 'خدمت موجود', unit: 'ساعت', unit_price: '500' }], total: 1 });
  form('purchase');
  fireEvent.mouseDown(await screen.findByRole('option', { name: /مشتری آزمایشی/ }));
  fireEvent.change(screen.getByLabelText('نوع ردیف'), { target: { value: 'service' } });
  fireEvent.focus(screen.getByRole('combobox', { name: 'خدمت' }));
  fireEvent.mouseDown(await screen.findByRole('option', { name: /خدمت موجود/ }));
  fireEvent.change(screen.getByLabelText('مقدار'), { target: { value: '3' } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
  expect(mocks.create.mock.calls[0][2].lines).toEqual([expect.objectContaining({ line_type: 'service', service_id: 'existing-service', quantity: '3', unit_price: '500', variant_id: null, warehouse_id: null })]);
});
it('shows and saves the purchase receipt expiration date configured on the product', async () => {
  mocks.goodsSearch.mockResolvedValue({ status: 'success', data: [{
    variant_id: 'variant', code: 'P1', name: 'کالای تاریخ‌دار', tracking_type: 'none', base_unit_id: 'unit',
    units: [{ id: 'unit', name: 'عدد', factor: '1' }], vat_rate: '0', default_price: '1000', stock: '0', total_stock: '0',
    receipt_specification_definitions: [{ id: 'builtin-expiration-date', label: 'تاریخ مصرف', kind: 'date', scope: 'receipt', unit: '', required: false, options: [] }],
  }] });
  form('purchase', undefined, [{ id: 'wh', name: 'انبار', is_default: true }]);
  fireEvent.mouseDown(await screen.findByRole('option', { name: /مشتری آزمایشی/ }));
  fireEvent.focus(screen.getByRole('combobox', { name: 'کالا' }));
  fireEvent.mouseDown(await screen.findByRole('option', { name: /کالای تاریخ‌دار/ }));
  fireEvent.change(screen.getByLabelText('مقدار'), { target: { value: '2' } });
  expect(screen.getByLabelText('تاریخ مصرف').closest('tr')).toBe(screen.getByRole('combobox', { name: 'کالا' }).closest('tr'));
  fireEvent.change(screen.getByLabelText('تاریخ مصرف'), { target: { value: '2027-01-15' } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
  expect(mocks.create.mock.calls[0][2].lines[0]).toMatchObject({
    variant_id: 'variant', warehouse_id: 'wh', receipt_specification_values: { 'builtin-expiration-date': '2027-01-15' },
  });
});
it.each(['sale', 'purchase', 'proforma'] as const)('simplifies the %s header and places the invoice number first', (kind) => {
  const { container } = form(kind);
  expect(screen.queryByLabelText(/نوع تسویه/)).toBeNull();
  expect(screen.queryByLabelText(/تاریخ سررسید/)).toBeNull();
  expect(container.querySelector('section input')?.id).toBe('iv_no');
  const headers = screen.getAllByRole('columnheader').map((h) => h.textContent);
  expect(headers.at(-1)).toBe(kind === 'proforma' ? '' : 'انبار');
  const quantityCell = screen.getByLabelText('مقدار').closest('td')!;
  expect(quantityCell.className).toContain('min-w-40');
  expect(quantityCell.getAttribute('data-grid-col')).toBe('2');
});
it('preserves settlement and due date when editing an existing invoice with those fields hidden', async () => {
  render(<PermissionsProvider permissions={[]}><InvoiceForm kind="sale" tenantId="tenant" fiscalYear={fy} warehouses={[]}
    defaultVatRate="0" nextNumber={1} existing={{ ...serviceInvoice, invoice_number: 1, invoice_date: '2026-06-01', due_date: '2026-06-15' }} /></PermissionsProvider>);
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.update).toHaveBeenCalledOnce());
  expect(mocks.update.mock.calls[0][3]).toMatchObject({ settlement_type: 'credit', due_date: '2026-06-15' });
});
it.each([false, true])('shows the saved Moadian preference %s in the simple retail form and submits the next selection', async (preference) => {
  mocks.retail = true;
  render(<PermissionsProvider permissions={[]}><InvoiceForm kind="sale" tenantId="tenant" fiscalYear={fy} warehouses={[]}
    defaultVatRate="0" nextNumber={1} copyFrom={serviceInvoice} sendToTaxpayerDefault={preference} /></PermissionsProvider>);
  // New invoices without a copy use the simple retail layout as well.
  const toggle = screen.getByRole('checkbox', { name: 'ارسال به سامانه مودیان' }) as HTMLInputElement;
  expect(toggle.checked).toBe(preference);
  expect(toggle.closest('.hidden')).toBeNull();
  fireEvent.click(toggle);
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
  expect(mocks.create.mock.calls[0][2].send_to_taxpayer_system).toBe(!preference);
});
it('keeps the Moadian checkbox visible in the simple retail layout', () => {
  mocks.retail = true;
  form('sale');
  expect((screen.getByRole('checkbox', { name: /جزئیات بیشتر/ }) as HTMLInputElement).checked).toBe(false);
  expect(screen.getByRole('checkbox', { name: 'ارسال به سامانه مودیان' }).closest('.hidden')).toBeNull();
});

it('automatically calculates mixed sale VAT from item rates even when copied from a VAT-disabled invoice', async () => {
  const mixed = { ...serviceInvoice, lines: [
    { ...serviceInvoice.lines![0], line_type: 'goods', service_id: null, variant_id: 'taxed', warehouse_id: 'wh', unit_id: 'unit', item_name: 'مشمول', vat_rate: '10', current_vat_rate: '7' },
    { ...serviceInvoice.lines![0], line_type: 'goods', service_id: null, variant_id: 'exempt', warehouse_id: 'wh', unit_id: 'unit', item_name: 'بدون مالیات', vat_rate: '10', current_vat_rate: '0' },
  ] } as Invoice;
  form('sale', mixed, [{ id: 'wh', name: 'انبار' }]);
  expect(screen.queryByRole('checkbox', { name: 'محاسبه مالیات بر ارزش افزوده' })).toBeNull();
  expect(screen.getByText(/مالیات کالاها طبق تنظیمات هر کالا/)).toBeTruthy();
  const totals = screen.getByRole('button', { name: 'ذخیره' }).closest('aside')!;
  expect(totals.textContent).toContain('۴٬۱۴۰');
  // Sending to Moadian remains an independent choice.
  expect(screen.getByRole('checkbox', { name: 'ارسال به سامانه مودیان' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
  expect(mocks.create.mock.calls[0][2]).toMatchObject({ vat_enabled: true, send_to_taxpayer_system: false });
});

it('retains the independent VAT switch on purchase invoices', async () => {
  form('purchase', serviceInvoice);
  fireEvent.click(screen.getByRole('checkbox', { name: 'محاسبه مالیات بر ارزش افزوده' }));
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(mocks.create).toHaveBeenCalledOnce());
  expect(mocks.create.mock.calls[0][2].vat_enabled).toBe(true);
});

it('reviews an imported row, converts toman, and blocks posting until the source total matches', async () => {
  const extractor = await import('./purchaseDocument');
  const read = vi.spyOn(extractor, 'readPurchaseDocument').mockResolvedValue({
    text: 'شماره فاکتور: 17', rows: [{ name: 'نصب', quantity: '2', price: '100', discount: '', taxCode: '', evidence: 'نصب 2 100', page: 1, selected: true }],
  });
  Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: () => 'blob:invoice' });
  Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: () => {} });
  mocks.serviceList.mockResolvedValue({items:[{id:'service',code:'1',description:'نصب',unit:'مورد',unit_price:'0'}],total:1});
  mocks.upload.mockResolvedValue({status:'success',data:{attachment_name:'scan.png'}});
  try {
    form();
    fireEvent.mouseDown(await screen.findByRole('option', {name:/مشتری آزمایشی/}));
    const source = new File(['sample'], 'scan.png', {type:'image/png'});
    fireEvent.change(screen.getByLabelText(/خواندن فاکتور خرید/), {target:{files:[source]}});
    fireEvent.change(await screen.findByLabelText(/واحد پول سند/), {target:{value:'toman'}});
    fireEvent.change(screen.getByLabelText(/جمع نهایی روی اصل سند/), {target:{value:'201'}});
    fireEvent.click(screen.getByRole('button', {name:/انتقال ردیف/}));
    fireEvent.click(screen.getByRole('button', {name:'ذخیره'}));
    await screen.findAllByText(/برای هر ردیف خوانده‌شده/);
    fireEvent.change(screen.getByLabelText('نوع ردیف'), {target:{value:'service'}});
    fireEvent.focus(screen.getByRole('combobox',{name:'خدمت'}));
    fireEvent.mouseDown(await screen.findByRole('option',{name:/نصب/}));
    fireEvent.click(screen.getByRole('button',{name:'ذخیره'}));
    await screen.findAllByText(/جمع نهایی فرم با اصل سند برابر نیست/);
    expect(mocks.create).not.toHaveBeenCalled();
    fireEvent.input(screen.getByLabelText('جمع اصل سند (ریال)'), {target:{value:'2000'}});
    fireEvent.click(screen.getByRole('button',{name:'ذخیره'}));
    await waitFor(()=>expect(mocks.upload).toHaveBeenCalledOnce());
    expect(mocks.create.mock.calls[0][2]).toMatchObject({supplier_invoice_number:'17',import_total:'2000',lines:[{quantity:'2',unit_price:'1000',service_id:'service'}]});
  } finally {read.mockRestore();}
});
