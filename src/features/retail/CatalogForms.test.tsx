import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ customer: vi.fn(), finalize: vi.fn(), push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }) }));
vi.mock('./actions', () => ({ createRetailCustomerAction: mocks.customer, finalizeRetailOpeningAction: mocks.finalize,
  createRetailOpeningAction: vi.fn(), createRetailProductAction: vi.fn(), updateRetailPriceAction: vi.fn() }));
import { FinalizeOpeningButton, SimpleCustomerForm } from './CatalogForms';
beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

it('keeps creation locked after success until navigation replaces the form', async () => {
  mocks.customer.mockResolvedValue({ status: 'success', data: { id: 'customer' } });
  render(<SimpleCustomerForm tenantId="tenant-a" />);
  fireEvent.change(screen.getByLabelText(/نام مشتری/), { target: { value: 'مشتری' } });
  const form = screen.getByRole('button', { name: 'ذخیره مشتری' }).closest('form')!;
  fireEvent.submit(form); fireEvent.submit(form);
  await waitFor(() => expect(mocks.push).toHaveBeenCalledWith('/retail/tenant-a/customers?created=1'));
  fireEvent.submit(form);
  expect(mocks.customer).toHaveBeenCalledTimes(1);
  expect((screen.getByRole('button', { name: 'ذخیره مشتری' }) as HTMLButtonElement).disabled).toBe(true);
});

it('keeps entered customer data after an API error and allows retry', async () => {
  mocks.customer.mockResolvedValue({ status: 'error', message: 'موبایل نامعتبر است' });
  render(<SimpleCustomerForm tenantId="tenant-a" />);
  fireEvent.change(screen.getByLabelText(/نام مشتری/), { target: { value: 'مشتری' } });
  const form = screen.getByRole('button', { name: 'ذخیره مشتری' }).closest('form')!;
  fireEvent.submit(form);
  await screen.findByText('موبایل نامعتبر است');
  expect((screen.getByLabelText(/نام مشتری/) as HTMLInputElement).value).toBe('مشتری');
  fireEvent.submit(form);
  await waitFor(() => expect(mocks.customer).toHaveBeenCalledTimes(2));
  expect(mocks.push).not.toHaveBeenCalled();
});

it('retries finalization against the same receipt after an accounting error and locks on success', async () => {
  mocks.finalize.mockResolvedValueOnce({ status: 'error', message: 'خطای حسابداری' }).mockResolvedValueOnce({ status: 'success', data: {} });
  render(<FinalizeOpeningButton tenantId="tenant-a" transactionId="same-draft" />);
  const button = screen.getByRole('button', { name: 'قطعی‌سازی رسید و ثبت موجودی' });
  fireEvent.click(button); await screen.findByText('خطای حسابداری');
  fireEvent.click(button); await waitFor(() => expect(mocks.refresh).toHaveBeenCalledTimes(1));
  expect(mocks.finalize.mock.calls).toEqual([['tenant-a', 'same-draft'], ['tenant-a', 'same-draft']]);
  expect((button as HTMLButtonElement).disabled).toBe(true);
});
