import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ConnectorSettings } from './ConnectorSettings';

const mocks = vi.hoisted(() => ({ create: vi.fn(), revoke: vi.fn() }));
vi.mock('./actions', () => ({
  createConnectorKeyAction: mocks.create,
  revokeConnectorKeyAction: mocks.revoke,
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

it('creates a scoped server key and displays its secret once', async () => {
  mocks.create.mockResolvedValue({ status: 'success', data: {
    id: 'key-a', name: 'سایت اصلی', key_prefix: 'rks_abcd_1234', secret: 'rks_abcd_123456-secret',
    scopes: ['catalog:read', 'orders:write', 'orders:read', 'events:read', 'payments:write'], allowed_origins: ['https://shop.example.com'],
    last_used_at: null, expires_at: null, revoked_at: null, created_at: '2026-11-06T00:00:00Z',
  } });
  render(<ConnectorSettings tenantId="tenant-a" initial={[]} />);
  fireEvent.change(screen.getByLabelText('نام اتصال'), { target: { value: 'سایت اصلی' } });
  fireEvent.change(screen.getByLabelText(/دامنه‌های مجاز/), { target: { value: 'https://shop.example.com' } });
  fireEvent.click(screen.getByRole('button', { name: 'ساخت کلید اتصال' }));
  await waitFor(() => expect(mocks.create).toHaveBeenCalledWith('tenant-a', {
    name: 'سایت اصلی', scopes: ['catalog:read', 'orders:write', 'orders:read', 'events:read', 'payments:write'], allowed_origins: ['https://shop.example.com'],
  }));
  expect(await screen.findByText('rks_abcd_123456-secret')).toBeTruthy();
  expect(screen.getByText('این کلید فقط همین یک‌بار نمایش داده می‌شود.')).toBeTruthy();
});
