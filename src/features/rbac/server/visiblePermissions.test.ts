import { expect, it, vi } from 'vitest';
import type { Permission } from '@/types/api';
import { visiblePermissions } from './visiblePermissions';
const mocks = vi.hoisted(() => ({ entitlements: vi.fn() }));
vi.mock('server-only', () => ({}));
vi.mock('@/features/subscription/actions', () => ({ getMyEntitlementsAction: mocks.entitlements }));

it('exposes shared POS permissions under RETAIL only for retail-enabled companies', async () => {
  const permissions: Permission[] = [{ id: 'p', code: 'store:pos:sell', module_code: 'STOREFRONT', resource: 'pos', action: 'sell', description: '' }];
  mocks.entitlements.mockResolvedValue({ status: 'success', data: [
    { code: 'RETAIL', enabled: true, features: [] }, { code: 'STOREFRONT', enabled: false, source: 'global_off', features: [] },
  ] });
  expect(await visiblePermissions('a', permissions)).toEqual([{ ...permissions[0], module_code: 'RETAIL' }]);
  mocks.entitlements.mockResolvedValue({ status: 'success', data: [
    { code: 'RETAIL', enabled: false, features: [] }, { code: 'STOREFRONT', enabled: false, source: 'global_off', features: [] },
  ] });
  expect(await visiblePermissions('b', permissions)).toEqual([]);
});
