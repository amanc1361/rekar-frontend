import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PartyForm } from './PartyForm';
import * as actions from './actions';
import type { Party } from './types';

vi.mock('./actions', () => ({
  countriesAction: vi.fn(), provincesAction: vi.fn(), citiesAction: vi.fn(), nextPartyCodeAction: vi.fn(),
  createPartyAction: vi.fn(), updatePartyAction: vi.fn(), deletePartyAction: vi.fn(),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock('@/features/store/workspace', () => ({ useRetailWorkspace: () => false, useStorePath: () => (path: string) => `/store/${path}` }));
vi.mock('@/features/rbac/hooks/PermissionsContext', () => ({ usePermissions: () => ({ can: () => true }) }));
vi.mock('@/components/ui/ConfirmDialog', () => ({ confirmAction: vi.fn() }));

const countries = [{ id: 1, name: 'ایران' }, { id: 2, name: 'ترکیه' }];
const provinces = [{ id: 10, name: 'تهران' }, { id: 20, name: 'اصفهان' }];
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => { resolve = r; });
  return { promise, resolve };
}
function choose(label: string, name: string) {
  fireEvent.focus(screen.getByRole('combobox', { name: label }));
  fireEvent.mouseDown(screen.getByRole('option', { name }));
}
function value(label: string) { return (screen.getByRole('combobox', { name: label }) as HTMLInputElement).value; }

beforeEach(() => {
  vi.mocked(actions.countriesAction).mockResolvedValue({ status: 'success', data: countries });
  vi.mocked(actions.provincesAction).mockResolvedValue({ status: 'success', data: provinces });
  vi.mocked(actions.citiesAction).mockResolvedValue({ status: 'success', data: [{ id: 100, name: 'تهران' }] });
  vi.mocked(actions.nextPartyCodeAction).mockResolvedValue({ status: 'success', data: { code: '1' } });
  vi.mocked(actions.createPartyAction).mockResolvedValue({ status: 'error', message: 'پایان تست' });
});
afterEach(() => { cleanup(); vi.resetAllMocks(); });

it('defaults to Iran and saves the selected address hierarchy', async () => {
  render(<PartyForm tenantId="tenant" fiscalYear={null} />);
  await waitFor(() => expect(value('کشور')).toBe('ایران'));
  await waitFor(() => expect((screen.getByLabelText('استان') as HTMLInputElement).disabled).toBe(false));
  choose('استان', 'تهران');
  await waitFor(() => expect((screen.getByLabelText('شهر') as HTMLInputElement).disabled).toBe(false));
  choose('شهر', 'تهران');
  choose('کشور', 'ایران');
  expect(value('استان')).toBe('تهران');
  expect(value('شهر')).toBe('تهران');
  fireEvent.change(screen.getByLabelText(/نام \/ عنوان/), { target: { value: 'مشتری تست' } });
  fireEvent.change(screen.getByLabelText('آدرس کامل'), { target: { value: 'خیابان نمونه، پلاک ۱۲' } });
  fireEvent.change(screen.getByLabelText('کد پستی'), { target: { value: '1234567890' } });
  fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }));
  await waitFor(() => expect(actions.createPartyAction).toHaveBeenCalledWith('tenant', expect.objectContaining({
    country_id: 1, province_id: 10, city_id: 100, address: 'خیابان نمونه، پلاک ۱۲', postal_code: '1234567890',
  })));
});

it('ignores an old province response after country changes', async () => {
  const old = deferred<Awaited<ReturnType<typeof actions.provincesAction>>>();
  vi.mocked(actions.provincesAction).mockImplementation((id) => id === 1 ? old.promise : Promise.resolve({ status: 'success', data: [{ id: 30, name: 'استان ترکیه' }] }));
  render(<PartyForm tenantId="tenant" fiscalYear={null} />);
  await waitFor(() => expect(value('کشور')).toBe('ایران'));
  choose('کشور', 'ترکیه');
  await waitFor(() => expect((screen.getByLabelText('استان') as HTMLInputElement).disabled).toBe(false));
  await act(async () => { old.resolve({ status: 'success', data: provinces }); });
  fireEvent.focus(screen.getByLabelText('استان'));
  expect(screen.getByRole('option', { name: 'استان ترکیه' })).toBeTruthy();
  expect(screen.queryByRole('option', { name: 'تهران' })).toBeNull();
});

it('clears dependent choices and ignores an old city response', async () => {
  const old = deferred<Awaited<ReturnType<typeof actions.citiesAction>>>();
  vi.mocked(actions.citiesAction).mockImplementation((id) => id === 10 ? old.promise : Promise.resolve({ status: 'success', data: [{ id: 200, name: 'اصفهان' }] }));
  render(<PartyForm tenantId="tenant" fiscalYear={null} />);
  await waitFor(() => expect((screen.getByLabelText('استان') as HTMLInputElement).disabled).toBe(false));
  choose('استان', 'تهران');
  await waitFor(() => expect(actions.citiesAction).toHaveBeenCalledWith(10));
  choose('استان', 'اصفهان');
  await waitFor(() => expect((screen.getByLabelText('شهر') as HTMLInputElement).disabled).toBe(false));
  await act(async () => { old.resolve({ status: 'success', data: [{ id: 100, name: 'تهران' }] }); });
  choose('شهر', 'اصفهان');
  choose('کشور', 'ترکیه');
  expect(value('استان')).toBe('');
  expect(value('شهر')).toBe('');
  expect((screen.getByLabelText('شهر') as HTMLInputElement).disabled).toBe(true);
});

it('preserves an existing foreign address and removes its labels when the country changes', async () => {
  const existing = { id: 'party', name: 'تست', country_id: 2, country_name: 'ترکیه', province_id: 30, province_name: 'استان قدیمی', city_id: 300, city_name: 'شهر قدیمی', opening_status: 'none' } as Party;
  render(<PartyForm tenantId="tenant" fiscalYear={null} existing={existing} />);
  await waitFor(() => expect((screen.getByLabelText('کشور') as HTMLInputElement).disabled).toBe(false));
  expect(value('کشور')).toBe('ترکیه');
  expect(value('استان')).toBe('استان قدیمی');
  choose('کشور', 'ایران');
  expect(value('استان')).toBe('');
  expect(value('شهر')).toBe('');
});

it('shows geographic loading errors and retries', async () => {
  vi.mocked(actions.countriesAction).mockResolvedValueOnce({ status: 'error', message: 'خطای ارتباط' });
  render(<PartyForm tenantId="tenant" fiscalYear={null} />);
  await screen.findByText(/بارگذاری اطلاعات آدرس انجام نشد/);
  fireEvent.click(screen.getByRole('button', { name: 'تلاش مجدد' }));
  await waitFor(() => expect(value('کشور')).toBe('ایران'));
  expect(screen.queryByText(/بارگذاری اطلاعات آدرس انجام نشد/)).toBeNull();
});

it('recovers from a rejected province request', async () => {
  vi.mocked(actions.provincesAction).mockRejectedValueOnce(new Error('network'));
  render(<PartyForm tenantId="tenant" fiscalYear={null} />);
  await screen.findByText(/دریافت فهرست استان‌ها ناموفق بود/);
  fireEvent.click(screen.getByRole('button', { name: 'تلاش مجدد' }));
  await waitFor(() => expect(actions.provincesAction).toHaveBeenCalledTimes(2));
  await waitFor(() => expect((screen.getByLabelText('استان') as HTMLInputElement).disabled).toBe(false));
  choose('استان', 'تهران');
  expect(value('استان')).toBe('تهران');
});
