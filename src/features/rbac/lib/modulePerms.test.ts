import { describe, expect, it } from 'vitest';
import { hasModuleAccess } from './modulePerms';

describe('online shop and POS module access', () => {
  it('keeps online-shop permissions inside SHOP', () => {
    const access = { permissions: new Set(['store:order:read']), isOwner: false };

    expect(hasModuleAccess(access, 'SHOP')).toBe(true);
    expect(hasModuleAccess(access, 'STOREFRONT')).toBe(false);
  });

  it('keeps POS permissions inside STOREFRONT', () => {
    const access = { permissions: new Set(['store:pos:sell']), isOwner: false };

    expect(hasModuleAccess(access, 'STOREFRONT')).toBe(true);
    expect(hasModuleAccess(access, 'SHOP')).toBe(false);
  });
});
