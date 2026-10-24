import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Sidebar } from './Sidebar';
import { getTenantModuleSections } from '@/constants/app';

const mocks = vi.hoisted(() => ({ entitlements: vi.fn(), access: vi.fn(), close: vi.fn(), pathname: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: mocks.pathname, useParams: () => ({ tenantId: 'company-a' }) }));
vi.mock('@/features/subscription/actions', () => ({ getMyEntitlementsAction: mocks.entitlements }));
vi.mock('@/features/rbac/actions/access', () => ({ getMyAccessAction: mocks.access }));
vi.mock('./TenantShellContext', () => ({ useTenantShell: () => ({ tenant: null, mobileNavOpen: false, setMobileNavOpen: mocks.close }) }));
vi.mock('./Logo', () => ({ Logo: () => null }));
const retail = (enabled: boolean, source = 'plan') => ({ status: 'success', data: [
  { code: 'RETAIL', enabled, source, features: [] },
  { code: 'STOREFRONT', enabled: false, source: 'global_off', features: [] },
] });
beforeEach(() => {
  mocks.pathname.mockReturnValue('/tenants/company-a/subscription/modules');
  mocks.entitlements.mockResolvedValue(retail(true));
  mocks.access.mockResolvedValue({ isOwner: true, permissions: [] });
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it('links an enabled retail subscription directly to its workspace even when legacy POS is globally off', async () => {
  render(<Sidebar />);
  expect((await screen.findByRole('link', { name: 'نسخه فروشگاهی' })).getAttribute('href')).toBe('/retail/company-a');
  expect(getTenantModuleSections('company-a').find((s) => s.moduleCode === 'RETAIL')?.href).toBe('/retail/company-a');
});

it('shows the same entry for a cashier with retail operation permission', async () => {
  mocks.access.mockResolvedValue({ isOwner: false, permissions: ['store:pos:sell'] });
  render(<Sidebar />);
  expect((await screen.findByRole('link', { name: 'نسخه فروشگاهی' })).getAttribute('href')).toBe('/retail/company-a');
});

it('offers purchase to the owner without granting access to an inactive retail workspace', async () => {
  mocks.entitlements.mockResolvedValue(retail(false));
  render(<Sidebar />);
  expect((await screen.findByRole('link', { name: /نسخه فروشگاهی.*خرید/ })).getAttribute('href')).toBe('/tenants/company-a/subscription/modules');
});

it('hides retail from users without operation permissions and when globally disabled', async () => {
  mocks.access.mockResolvedValue({ isOwner: false, permissions: ['acc:journal:read'] });
  const view = render(<Sidebar />);
  await screen.findByRole('link', { name: 'حسابداری' });
  expect(screen.queryByRole('link', { name: /نسخه فروشگاهی/ })).toBeNull();
  mocks.access.mockResolvedValue({ isOwner: true, permissions: [] });
  mocks.entitlements.mockResolvedValue(retail(false, 'global_off'));
  fireEvent(window, new Event('focus'));
  await waitFor(() => expect(mocks.entitlements).toHaveBeenCalledTimes(2));
  expect(screen.queryByRole('link', { name: /نسخه فروشگاهی/ })).toBeNull();
  view.unmount();
});

it('refreshes the link when returning after an admin activates retail', async () => {
  mocks.entitlements.mockResolvedValue(retail(false));
  render(<Sidebar />);
  await screen.findByRole('link', { name: /نسخه فروشگاهی.*خرید/ });
  mocks.entitlements.mockResolvedValue(retail(true));
  fireEvent(window, new Event('focus'));
  await waitFor(() => expect(screen.getByRole('link', { name: 'نسخه فروشگاهی' }).getAttribute('href')).toBe('/retail/company-a'));
});
