import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ user: vi.fn(), permissions: vi.fn(), entitlements: vi.fn(), status: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('@/lib/auth/session', () => ({ requireVerifiedUser: mocks.user }));
vi.mock('@/features/rbac/server/guard', () => ({ loadPermissions: mocks.permissions }));
vi.mock('@/features/subscription/actions', () => ({ getMyEntitlementsAction: mocks.entitlements, moduleStatusAction: mocks.status }));
vi.mock('next/navigation', () => ({ notFound: () => { throw new Error('NOT_FOUND'); }, redirect: (path: string) => { throw new Error(`REDIRECT:${path}`); } }));
import { loadRetailContext, requireRetailArea } from './server';
const id = '11111111-1111-4111-8111-111111111111';
beforeEach(() => {
  vi.stubEnv('REKAR_RETAIL_TENANT_IDS', id);
  mocks.user.mockResolvedValue({ id: 'user-a', is_verified: true, full_name: 'فروشنده' });
  mocks.permissions.mockResolvedValue({ isOwner: false, permissions: new Set(['store:pos:sell']), tenantDetails: { tenant: { id, name: 'فروشگاه', is_active: true } } });
  mocks.entitlements.mockResolvedValue({ status: 'success', data: [{ code: 'STOREFRONT', name: '', enabled: true, source: 'plan', features: [] }] });
  mocks.status.mockResolvedValue({ status: 'success', data: { active_modules: 1 } });
});
afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });
describe('retail server boundary', () => {
  it('does not load company data outside the explicit pilot rollout', async () => {
    vi.stubEnv('REKAR_RETAIL_TENANT_IDS', '');
    await expect(loadRetailContext(id)).rejects.toThrow('NOT_FOUND');
    expect(mocks.permissions).not.toHaveBeenCalled();
  });
  it('rejects a user who is not a member even if a tenant ID is known', async () => {
    mocks.permissions.mockResolvedValue({ tenantDetails: null, permissions: new Set(), isOwner: false });
    await expect(loadRetailContext(id)).rejects.toThrow('NOT_FOUND');
  });
  it('does not treat an entitlement lookup error as access to all modules', async () => {
    mocks.entitlements.mockResolvedValue({ status: 'error', message: 'unavailable' });
    await expect(loadRetailContext(id)).rejects.toThrow('دریافت وضعیت دسترسی');
  });
  it('rejects an expired subscription', async () => {
    mocks.status.mockResolvedValue({ status: 'success', data: { active_modules: 0 } });
    await expect(loadRetailContext(id)).rejects.toThrow('REDIRECT:/retail?unavailable=1');
  });
  it('allows selling and denies register administration for a cashier', async () => {
    await expect(requireRetailArea(id, 'sales')).resolves.toHaveProperty('tenant.id', id);
    await expect(requireRetailArea(id, 'registers')).rejects.toThrow(`REDIRECT:/retail/${id}?denied=1`);
  });
});
