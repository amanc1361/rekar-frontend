import { describe, expect, it } from 'vitest';
import { canReadRetailDocument, canWriteRetailDocument } from './documents';
import type { RetailAccess } from './access';

function access(permissions: string[]): RetailAccess {
  return {
    isOwner: false,
    activeSubscriptions: 1,
    permissions: new Set(permissions),
    modules: [
      { code: 'RETAIL', name: 'نسخه فروشگاهی', enabled: true, source: 'plan', features: [] },
      { code: 'SAL', name: 'فروش', enabled: true, source: 'plan', features: [] },
    ],
  };
}

describe('retail document access', () => {
  it('keeps sale, purchase, proforma and return permissions independent', () => {
    const seller = access(['store:sale:read', 'store:sale:create']);
    expect(canReadRetailDocument(seller, 'invoice', 'sale')).toBe(true);
    expect(canWriteRetailDocument(seller, 'invoice', 'sale', 'create')).toBe(true);
    expect(canReadRetailDocument(seller, 'invoice', 'purchase')).toBe(false);
    expect(canReadRetailDocument(seller, 'return', 'sale-return')).toBe(true);
    // Store returns deliberately reuse the corresponding sale/purchase permissions.
    expect(canWriteRetailDocument(seller, 'return', 'sale-return', 'create')).toBe(true);
    expect(canWriteRetailDocument(seller, 'return', 'sale-return', 'update')).toBe(false);
  });

  it('honors disabled invoice entitlement for owners too', () => {
    const owner = access([]);
    owner.isOwner = true;
    owner.modules.find((module) => module.code === 'SAL')!.features = [{ feature_code: 'sal.invoices', name: '', enabled: false, source: 'override' }];
    expect(canReadRetailDocument(owner, 'invoice', 'sale')).toBe(false);
  });

  it('rejects unknown route segments', () => {
    expect(canReadRetailDocument(access(['store:sale:read']), 'invoice', 'unknown')).toBe(false);
  });
});
