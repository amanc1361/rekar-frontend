import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { DomainSettings } from './DomainSettings';

const mocks = vi.hoisted(() => ({ create: vi.fn(), verify: vi.fn(), remove: vi.fn() }));
vi.mock('./actions', () => ({
  createShopDomainAction: mocks.create,
  verifyShopDomainAction: mocks.verify,
  deleteShopDomainAction: mocks.remove,
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

it('shows DNS ownership instructions and verifies the domain explicitly', async () => {
  const pending = { id: 'domain-a', hostname: 'shop.example.com', status: 'pending' as const, verification_name: '_rekar-verification.shop.example.com', verification_value: 'rekar-verification=token', verified_at: null, created_at: '2026-11-06T00:00:00Z' };
  mocks.verify.mockResolvedValue({ status: 'success', data: { ...pending, status: 'verified', verified_at: '2026-11-06T01:00:00Z' } });
  render(<DomainSettings tenantId="tenant-a" initial={[pending]} routing={{ platform_hosts: ['app.example.com'], storefront_base_domain: 'shops.example.com', cname_target: 'edge.example.com' }} />);
  expect(screen.getByText(pending.verification_name)).toBeTruthy();
  expect(screen.getByText(pending.verification_value)).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'بررسی DNS' }));
  await waitFor(() => expect(mocks.verify).toHaveBeenCalledWith('tenant-a', 'domain-a'));
  expect(await screen.findByText('تأییدشده')).toBeTruthy();
});
