import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PrintControl } from './PrintControl';
import { baseConfig } from '@/features/printtemplates/presets';

const mocks = vi.hoisted(() => ({ templates: vi.fn(), defs: vi.fn(), values: vi.fn(), print: vi.fn(), auto: '1' }));
vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams(`print=${mocks.auto}`) }));
vi.mock('@/features/printtemplates/actions', () => ({ listTemplatesAction: mocks.templates }));
vi.mock('@/features/customfields/actions', () => ({ listFieldDefsAction: mocks.defs, getFieldValuesAction: mocks.values }));
vi.mock('./DocumentPrintSheets', () => ({ PRINT_SIZES: [{ key: 'a4', label: 'A4' }, { key: 'a5', label: 'A5' }, { key: 'receipt', label: 'فیش' }], DocumentPrintSheets: (props: unknown) => { mocks.print(props); return <div data-testid="print-job" />; } }));
const cfg = baseConfig(); cfg.header.title = 'قالب فروش';
const template = { id: 'tpl', doc_type: 'sale', paper: 'a4', name: 'فروش', config: cfg, is_default: true };
const doc = { title: 'فروش' } as never;
const deferred = <T,>() => { let resolve!: (v: T) => void; const promise = new Promise<T>((r) => { resolve = r; }); return { promise, resolve }; };
beforeEach(() => {
  vi.clearAllMocks(); localStorage.clear(); mocks.auto = '1';
  mocks.templates.mockResolvedValue({ status: 'success', data: [template] });
  mocks.defs.mockResolvedValue({ status: 'success', data: [{ id: 'field', label: 'بارنامه', field_type: 'text', is_active: true }] });
  mocks.values.mockResolvedValue({ status: 'success', data: { field: '123' } });
});
afterEach(cleanup);
it('waits for templates AND custom values before automatic printing', async () => {
  const templates = deferred<unknown>(), values = deferred<unknown>();
  mocks.templates.mockReturnValue(templates.promise); mocks.values.mockReturnValue(values.promise);
  render(<PrintControl tenantId="tenant" docType="sale" docId="invoice" company={null} doc={doc} />);
  expect((screen.getByRole('button', { name: 'چاپ' }) as HTMLButtonElement).disabled).toBe(true);
  await act(async () => templates.resolve({ status: 'success', data: [template] }));
  expect(mocks.print).not.toHaveBeenCalled();
  await act(async () => values.resolve({ status: 'success', data: { field: '123' } }));
  await waitFor(() => expect(mocks.print).toHaveBeenCalled());
  expect(mocks.print.mock.calls.at(-1)![0]).toMatchObject({ template: cfg, doc: { custom: [{ k: 'بارنامه', v: '123' }] } });
});
it('shows load failure and retries instead of silently printing the standard layout', async () => {
  mocks.templates.mockResolvedValueOnce({ status: 'error', message: 'قطع ارتباط' });
  render(<PrintControl tenantId="tenant" docType="sale" docId="invoice" company={null} doc={doc} />);
  await screen.findByText(/قطع ارتباط/);
  expect(mocks.print).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'تلاش مجدد' }));
  await waitFor(() => expect(mocks.print).toHaveBeenCalled());
});
it('does not print stale templates or custom values when the tenant changes', async () => {
  mocks.auto = '0';
  const { rerender } = render(<PrintControl tenantId="one" docType="sale" docId="invoice" company={null} doc={doc} />);
  await waitFor(() => expect((screen.getByRole('button', { name: 'چاپ' }) as HTMLButtonElement).disabled).toBe(false));
  const templates = deferred<unknown>(); mocks.templates.mockReturnValueOnce(templates.promise);
  rerender(<PrintControl tenantId="two" docType="sale" docId="invoice" company={null} doc={doc} />);
  expect((screen.getByRole('button', { name: 'چاپ' }) as HTMLButtonElement).disabled).toBe(true);
  expect(mocks.print).not.toHaveBeenCalled();
});
