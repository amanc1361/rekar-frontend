import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TenantsManager } from './TenantsManager';
import type { AdminTenantListItem } from '../types';

const mocks = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn(), confirm: vi.fn(), toggle: vi.fn() }));
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: mocks.push, refresh: mocks.refresh }),
  usePathname: () => '/platform-admin/tenants',
  useSearchParams: () => new URLSearchParams('q=مالک&status=active&sort=name&per_page=50&page=2'),
}));
vi.mock('../actions', () => ({ setAdminTenantActiveAction: mocks.toggle }));
vi.mock('@/components/ui/ConfirmDialog', () => ({ confirmAction: mocks.confirm }));

const tenant = (id: string): AdminTenantListItem => ({
  id, name: `شرکت ${id}`, subdomain: id, owner_name: 'مالک', owner_phone: '09123456789', is_active: true,
  user_count: 2, plan_name: 'بدون اشتراک', sub_status: 'expired', expires_at: null, created_at: '2026-12-24',
});
const props = { initialTenants: [tenant('اول')], total: 130, initialSearch: 'مالک', page: 2, perPage: 50, status: 'active', sort: 'name' };
beforeEach(() => { mocks.confirm.mockResolvedValue(true); mocks.toggle.mockResolvedValue({ status: 'success' }); });
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it('replaces visible rows with the new server page and search results', () => {
  const { rerender } = render(<TenantsManager {...props} />);
  expect(screen.getByText('شرکت اول')).toBeTruthy();
  rerender(<TenantsManager {...props} initialTenants={[tenant('دوم')]} initialSearch="جستجوی جدید" page={1} />);
  expect(screen.queryByText('شرکت اول')).toBeNull();
  expect(screen.getByText('شرکت دوم')).toBeTruthy();
  expect((screen.getByLabelText('جستجوی شرکت یا مالک') as HTMLInputElement).value).toBe('جستجوی جدید');
});

it('changes page using applied search and filters rather than an unsaved draft', () => {
  render(<TenantsManager {...props} />);
  fireEvent.change(screen.getByLabelText('جستجوی شرکت یا مالک'), { target: { value: 'متن ثبت نشده' } });
  fireEvent.click(screen.getByRole('button', { name: 'صفحه بعد' }));
  const url = new URL(mocks.push.mock.calls[0][0], 'https://test.local');
  expect(Object.fromEntries(url.searchParams)).toEqual({ q: 'مالک', status: 'active', sort: 'name', per_page: '50', page: '3' });
});

it('resets page when filtering and searches across the full directory', () => {
  render(<TenantsManager {...props} />);
  fireEvent.change(screen.getByLabelText('وضعیت شرکت'), { target: { value: 'suspended' } });
  let url = new URL(mocks.push.mock.calls[0][0], 'https://test.local');
  expect(url.searchParams.get('page')).toBeNull();
  expect(url.searchParams.get('status')).toBe('suspended');
  fireEvent.change(screen.getByLabelText('جستجوی شرکت یا مالک'), { target: { value: '  جدید  ' } });
  fireEvent.click(screen.getByRole('button', { name: 'جستجو' }));
  url = new URL(mocks.push.mock.calls.at(-1)![0], 'https://test.local');
  expect(url.searchParams.get('q')).toBe('جدید');
  expect(url.searchParams.get('per_page')).toBe('50');
});

it('offers a clear reset for empty results and does not call an absent subscription expired', () => {
  const { rerender } = render(<TenantsManager {...props} />);
  expect(screen.getByText('بدون اشتراک')).toBeTruthy();
  expect(screen.queryByText('منقضی')).toBeNull();
  rerender(<TenantsManager {...props} initialTenants={[]} total={0} page={1} />);
  fireEvent.click(screen.getByRole('button', { name: 'نمایش همه شرکت‌ها' }));
  expect(mocks.push).toHaveBeenLastCalledWith('/platform-admin/tenants');
});

it('refreshes server results after changing status, including filtered result membership', async () => {
  render(<TenantsManager {...props} />);
  fireEvent.click(screen.getByRole('button', { name: 'تعلیق شرکت شرکت اول' }));
  await waitFor(() => expect(mocks.toggle).toHaveBeenCalledWith('اول', false));
  await waitFor(() => expect(mocks.refresh).toHaveBeenCalled());
});

it('keeps pagination small for a large company directory', () => {
  render(<TenantsManager {...props} total={500000} />);
  expect(screen.getAllByRole('button').length).toBeLessThan(20);
});
