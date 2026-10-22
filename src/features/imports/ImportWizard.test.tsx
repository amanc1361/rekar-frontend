import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ImportWizard } from './ImportWizard';
import { importKindsAction, inspectAction, runImportAction } from './actions';

vi.mock('./actions', () => ({
  importKindsAction: vi.fn(), inspectAction: vi.fn(), runImportAction: vi.fn(),
  templateAction: vi.fn(), voucherBatchesAction: vi.fn(), deleteVoucherBatchAction: vi.fn(),
}));
vi.mock('@/components/ui/ConfirmDialog', () => ({ confirmAction: vi.fn(async () => true) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it.each([false, true])('sends product options and invalidates the preview (null errors: %s)', async (nullErrors) => {
  vi.mocked(importKindsAction).mockResolvedValue({ status: 'success', data: [{
    key: 'products', title: 'کالاها', description: '', module: 'inventory',
    fields: [{ key: 'code', title: 'کد کالا', required: true }, { key: 'category', title: 'گروه اصلی', required: false }, { key: 'subcategory', title: 'زیرگروه', required: false }],
  }] });
  vi.mocked(inspectAction).mockResolvedValue({ status: 'success', data: {
    sheets: [{ name: 'Sheet1', headers: ['کد کالا', 'گروه اصلی', 'زیرگروه'], total_rows: 1, preview: [['1', 'ابزار', 'پیچ']] }],
    sheet: 'Sheet1', mapping: { code: 0, category: 1, subcategory: 2 },
  } });
  vi.mocked(runImportAction).mockResolvedValue({ status: 'success', data: {
    dry_run: true, total_rows: 1, created: 0, updated: 0, skipped: 0, errors: nullErrors ? null as unknown as [] : [], info: { valid_products: 0, valid_updates: 1, categories_created: ['ابزار/پیچ'], units_created: ['کلاف'] },
  } });
  const { container } = render(<ImportWizard tenantId="tenant" module="inventory" />);
  await screen.findByText('دریافت فایل نمونه');
  const create = screen.getByLabelText('ساخت خودکار گروه و زیرگروه‌های ناموجود') as HTMLInputElement;
  const units = screen.getByLabelText('ساخت خودکار واحدهای ناموجود') as HTMLInputElement;
  expect(create.checked).toBe(true);
  expect(units.checked).toBe(true);
  fireEvent.change(container.querySelector('input[type=file]')!, { target: { files: [new File(['test'], 'products.xlsx')] } });
  await screen.findByRole('combobox', { name: 'ستون کد کالا' });
  const update = screen.getByLabelText('به‌روزرسانی گروه‌بندی کالاهای موجود بر اساس کد کالا');
  await waitFor(() => expect((update as HTMLInputElement).disabled).toBe(false));
  fireEvent.click(update);
  fireEvent.click(screen.getByText('بررسی بدون ثبت'));
  await waitFor(() => expect(runImportAction).toHaveBeenCalledTimes(1));
  const form = vi.mocked(runImportAction).mock.calls[0][2];
  expect(form.get('create_categories')).toBe('true');
  expect(form.get('create_units')).toBe('true');
  expect(form.get('update_categories')).toBe('true');
  expect(JSON.parse(String(form.get('mapping')))).toEqual({ code: 0, category: 1, subcategory: 2 });
  await screen.findByText('ابزار/پیچ');
  await screen.findByText('کلاف');
  const final = screen.getByText('ورود نهایی').closest('button')!;
  await waitFor(() => expect(final.disabled).toBe(false));
  fireEvent.click(units);
  expect(final.disabled).toBe(true);
  expect(screen.queryByText('ابزار/پیچ')).toBeNull();
});

it('shows automatic accounting prerequisites for customer import', async () => {
  vi.mocked(importKindsAction).mockResolvedValue({ status: 'success', data: [{
    key: 'customers', title: 'مشتریان', description: 'ورود مشتریان', module: 'store',
    fields: [{ key: 'name', title: 'نام مشتری', required: true }],
  }] });
  render(<ImportWizard tenantId="tenant" module="store" />);
  await screen.findByText('پیش‌نیازهای خودکار ورود طرف حساب‌ها');
  expect(screen.getByText(/تفصیلی متناسب با نوع طرف حساب ساخته/)).toBeTruthy();
  expect(screen.getByText(/سند مانده قبلی در ابتدای دوره مالی باز ثبت می‌شود/)).toBeTruthy();
  expect(importKindsAction).toHaveBeenCalledWith('tenant', 'store');
});
