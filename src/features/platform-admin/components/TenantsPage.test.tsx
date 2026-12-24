import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import AdminTenantsPage from '@/app/platform-admin/(panel)/tenants/page';

const mocks = vi.hoisted(() => ({ list: vi.fn(), redirect: vi.fn((url: string) => { throw new Error(`redirect:${url}`); }) }));
vi.mock('../actions', () => ({ listAdminTenantsAction: mocks.list }));
vi.mock('next/navigation', () => ({ redirect: mocks.redirect }));
vi.mock('./TenantsManager', () => ({ TenantsManager: () => <div>فهرست شرکت‌ها</div> }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it('recovers an out-of-range bookmark without losing the applied search, size or status', async () => {
  mocks.list.mockResolvedValue({ status: 'success', data: { data: [], total: 130 } });
  await expect(AdminTenantsPage({ searchParams: Promise.resolve({ q: 'مالک', page: '99', per_page: '50', status: 'suspended', sort: 'name' }) })).rejects.toThrow('redirect:');
  const url = new URL(mocks.redirect.mock.calls[0][0], 'https://test.local');
  expect(Object.fromEntries(url.searchParams)).toEqual({ q: 'مالک', status: 'suspended', sort: 'name', per_page: '50', page: '3' });
});

it('shows a loading failure as an error instead of reporting that no companies exist', async () => {
  mocks.list.mockResolvedValue({ status: 'error', message: 'دریافت شرکت‌ها انجام نشد' });
  render(await AdminTenantsPage({ searchParams: Promise.resolve({}) }));
  expect(screen.getByText('دریافت شرکت‌ها انجام نشد')).toBeTruthy();
  expect(screen.queryByText('فهرست شرکت‌ها')).toBeNull();
  expect(mocks.redirect).not.toHaveBeenCalled();
});
