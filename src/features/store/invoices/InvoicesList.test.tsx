import type { ReactNode } from 'react';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Invoice } from './types';
import { InvoicesList } from './InvoicesList';
import { PermissionsProvider } from '@/features/rbac/hooks/PermissionsContext';
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock('./actions', () => ({ listInvoicesAction: vi.fn(), deleteInvoiceAction: vi.fn() }));
vi.mock('./InvoiceAttachmentPreview', () => ({ InvoiceAttachmentPreview: ({ invoice, onClose }: { invoice: Invoice; onClose: () => void }) => <div role="dialog"><span>{invoice.attachment_name}</span><button onClick={onClose}>بستن</button></div> }));
vi.mock('@/components/ui/ServerDataTable', () => ({ ServerDataTable: ({ columns, filterLayout }: { columns: { key: string; render: (v: Invoice) => ReactNode; rangeFilterLayout?: string }[]; filterLayout?: string }) => <div>
  <span data-testid="invoice-filter-layout">{filterLayout}</span>
  <span data-testid="invoice-date-filter-layout">{columns.find((c) => c.key === 'invoice_date')?.rangeFilterLayout}</span>{[
  { id: 'with', attachment_name: 'scan.pdf' }, { id: 'without', attachment_name: '' },
].map((v) => <div key={v.id} data-testid={v.id}>{columns.find((c) => c.key === 'actions')?.render(v as Invoice)}</div>)}</div> }));
afterEach(cleanup);
it('opens an attached file from row actions without navigating to the invoice', () => {
  render(<PermissionsProvider permissions={['*']}><InvoicesList tenantId="tenant" kind="sale" /></PermissionsProvider>);
  const row = within(screen.getByTestId('with'));
  expect(row.getByRole('link', { name: 'مشاهده' })).toBeTruthy();
  expect(row.getByRole('link', { name: 'ویرایش' })).toBeTruthy();
  fireEvent.click(row.getByRole('button', { name: 'مشاهده پیوست' }));
  expect(screen.getByRole('dialog').textContent).toContain('scan.pdf');
  expect(within(screen.getByTestId('without')).queryByRole('button', { name: 'مشاهده پیوست' })).toBeNull();
  expect(screen.getByTestId('invoice-filter-layout').textContent).toBe('panel');
  expect(screen.getByTestId('invoice-date-filter-layout').textContent).toBe('column');
  fireEvent.click(screen.getByRole('button', { name: 'بستن' })); expect(screen.queryByRole('dialog')).toBeNull();
});
