import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { TenantOwnershipManager } from './TenantOwnershipManager';
import type { AdminUserListItem } from '../types';

const mocks = vi.hoisted(() => ({ search: vi.fn(), transfer: vi.fn(), confirm: vi.fn(), refresh: vi.fn() }));
vi.mock('../actions', () => ({ listAdminUsersAction: mocks.search, transferAdminTenantOwnershipAction: mocks.transfer }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: mocks.refresh }) }));
vi.mock('@/components/ui/ConfirmDialog', () => ({ confirmAction: mocks.confirm }));

const user = (id: string, active = true): AdminUserListItem => ({
  id, full_name: `کاربر ${id}`, phone: '09123456789', email: '', is_active: active,
  is_verified: true, tenant_count: 2, last_login_at: null, created_at: '',
});
const renderPanel = () => render(<TenantOwnershipManager tenantId="company" tenantName="شرکت نمونه" ownerId="old" ownerName="مالک قبلی" />);
async function selectTarget() {
  fireEvent.click(screen.getByRole('button', { name: 'جستجوی کاربر' }));
  const radio = await screen.findByRole('radio', { name: /کاربر new/ });
  fireEvent.click(radio);
}
beforeEach(() => {
  mocks.search.mockResolvedValue({ status: 'success', data: { data: [user('new'), user('old'), user('inactive', false)], total: 3 } });
  mocks.transfer.mockResolvedValue({ status: 'success' });
  mocks.confirm.mockResolvedValue(true);
});
afterEach(() => { cleanup(); vi.resetAllMocks(); });

it('searches existing users and disables the current owner and inactive users', async () => {
  renderPanel();
  expect(screen.getByRole('button', { name: 'انتقال مالکیت' }).hasAttribute('disabled')).toBe(true);
  fireEvent.change(screen.getByRole('textbox', { name: 'جستجوی کاربر مقصد' }), { target: { value: '0912' } });
  await selectTarget();
  expect(mocks.search).toHaveBeenCalledWith('0912', 1);
  expect(screen.getByRole('radio', { name: /کاربر old/ }).hasAttribute('disabled')).toBe(true);
  expect(screen.getByRole('radio', { name: /کاربر inactive/ }).hasAttribute('disabled')).toBe(true);
});

it('confirms the company and selected user before transferring and refreshing', async () => {
  renderPanel();
  await selectTarget();
  fireEvent.click(screen.getByRole('button', { name: 'انتقال مالکیت' }));
  await waitFor(() => expect(mocks.refresh).toHaveBeenCalledOnce());
  expect(mocks.confirm.mock.calls[0][0]).toContain('شرکت نمونه');
  expect(mocks.confirm.mock.calls[0][0]).toContain('کاربر new');
  expect(mocks.confirm.mock.calls[0][0]).toContain('کلید خصوصی');
  expect(mocks.transfer).toHaveBeenCalledWith('company', 'new', 'old');
  expect(screen.getByText('مالکیت شرکت به «کاربر new» منتقل شد.')).toBeTruthy();
});

it('keeps the transfer unapplied when confirmation is cancelled', async () => {
  mocks.confirm.mockResolvedValue(false);
  renderPanel();
  await selectTarget();
  fireEvent.click(screen.getByRole('button', { name: 'انتقال مالکیت' }));
  await waitFor(() => expect(mocks.confirm).toHaveBeenCalledOnce());
  await waitFor(() => expect(screen.getByRole('button', { name: 'انتقال مالکیت' }).hasAttribute('disabled')).toBe(false));
  expect(mocks.transfer).not.toHaveBeenCalled();
  expect(mocks.refresh).not.toHaveBeenCalled();
});

it('shows a transfer conflict without claiming success', async () => {
  mocks.transfer.mockResolvedValue({ status: 'error', message: 'مالک شرکت تغییر کرده است؛ صفحه را تازه‌سازی کنید' });
  renderPanel();
  await selectTarget();
  fireEvent.click(screen.getByRole('button', { name: 'انتقال مالکیت' }));
  expect(await screen.findByText('مالک شرکت تغییر کرده است؛ صفحه را تازه‌سازی کنید')).toBeTruthy();
  expect(mocks.refresh).not.toHaveBeenCalled();
});

it('supports user search pagination and clears selection when the query changes', async () => {
  mocks.search.mockResolvedValue({ status: 'success', data: { data: [user('new')], total: 25 } });
  renderPanel();
  await selectTarget();
  fireEvent.click(screen.getByRole('button', { name: 'بعدی' }));
  await waitFor(() => expect(mocks.search).toHaveBeenCalledWith('', 2));
  fireEvent.change(screen.getByRole('textbox', { name: 'جستجوی کاربر مقصد' }), { target: { value: 'other' } });
  expect(screen.getByRole('button', { name: 'انتقال مالکیت' }).hasAttribute('disabled')).toBe(true);
  expect(screen.queryAllByRole('radio')).toHaveLength(0);
});
