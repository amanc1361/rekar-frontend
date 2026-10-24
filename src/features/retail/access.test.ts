import { describe, expect, it } from 'vitest';
import { canRunRetailOperation, canUseRetail, canUseRetailArea, type RetailAccess } from './access';
const retailModule = { code: 'RETAIL', name: 'نسخه فروشگاهی', enabled: true, source: 'plan' as const, features: [] };
const access = (over: Partial<RetailAccess> = {}): RetailAccess => ({
  isOwner: false,
  permissions: new Set(['store:pos:sell']),
  activeSubscriptions: 1,
  ...over,
  modules: over.modules
    ? (over.modules.some((module) => module.code === 'RETAIL') ? over.modules : [retailModule, ...over.modules])
    : [retailModule, { code: 'STOREFRONT', name: 'صندوق', enabled: true, source: 'plan', features: [] }],
});

describe('retail subscription access', () => {
  it('includes POS with RETAIL while the legacy POS product stays globally off', () => {
    const cashier = access({ modules: [retailModule, { code: 'STOREFRONT', name: '', enabled: false, source: 'global_off', features: [] }] });
    expect(canUseRetailArea(cashier, 'sales')).toBe(true);
    expect(canUseRetailArea(cashier, 'shifts')).toBe(true);
    expect(canUseRetailArea(cashier, 'registers')).toBe(false);
  });
  it('denies unavailable or expired subscription state even to owners', () => {
    expect(canUseRetail({ ...access(), modules: [{ code: 'SAL', name: '', enabled: true, source: 'plan', features: [] }] })).toBe(false);
    expect(canUseRetail({ ...access(), modules: [] })).toBe(false);
    expect(canUseRetailArea(access({ activeSubscriptions: 0, isOwner: true }), 'sales')).toBe(false);
    expect(canUseRetailArea(access({ modules: [{ code: 'RETAIL', name: '', enabled: false, source: 'global_off', features: [] }], isOwner: true }), 'sales')).toBe(false);
  });
  it('cashier can sell and view allowed shifts but cannot manage registers, accounts or reports', () => {
    expect(canUseRetailArea(access(), 'sales')).toBe(true);
    expect(canUseRetailArea(access(), 'shifts')).toBe(true);
    for (const area of ['registers', 'accounts', 'reports'] as const) expect(canUseRetailArea(access(), area)).toBe(false);
  });
  it('an accounting permission does not grant POS access', () => {
    expect(canUseRetailArea(access({ permissions: new Set(['acc:journal:create']) }), 'sales')).toBe(false);
  });
  it('explicit module feature restrictions remain effective for owners', () => {
    const owner = access({ isOwner: true, modules: [{ code: 'RETAIL', name: '', enabled: true, source: 'plan', features: [] }, { code: 'STOREFRONT', name: '', enabled: true, source: 'plan', features: [{ feature_code: 'sto.registers', name: '', enabled: false, source: 'override' }] }] });
    expect(canUseRetailArea(owner, 'registers')).toBe(false);
    expect(canUseRetailArea(owner, 'sales')).toBe(true);
  });
  it('reading products or customers never grants creation or inventory confirmation', () => {
    const reader = access({ modules: [{ code: 'SAL', enabled: true, name: '', source: 'plan', features: [] }, { code: 'INV', enabled: true, name: '', source: 'plan', features: [] }],
      permissions: new Set(['inv:product:read', 'store:party:read', 'inv:document:read']) });
    expect(canUseRetailArea(reader, 'products')).toBe(true);
    expect(canUseRetailArea(reader, 'customers')).toBe(true);
    expect(canRunRetailOperation(reader, 'createProduct')).toBe(false);
    expect(canRunRetailOperation(reader, 'createCustomer')).toBe(false);
    expect(canRunRetailOperation(reader, 'finalizeOpening')).toBe(false);
  });
  it('requires every supporting permission before creating an opening receipt', () => {
    const manager = access({ modules: [{ code: 'SAL', enabled: true, name: '', source: 'plan', features: [] }, { code: 'INV', enabled: true, name: '', source: 'plan', features: [] }, { code: 'ACC', enabled: true, name: '', source: 'plan', features: [] }],
      permissions: new Set(['inv:product:read', 'inv:document:read', 'inv:document:create']) });
    expect(canRunRetailOperation(manager, 'createOpening')).toBe(false);
    manager.permissions.add('inv:warehouse:read');
    expect(canRunRetailOperation(manager, 'createOpening')).toBe(false);
    manager.permissions.add('acc:fiscal_year:read');
    expect(canRunRetailOperation(manager, 'createOpening')).toBe(true);
    expect(canRunRetailOperation(manager, 'finalizeOpening')).toBe(false);
    manager.isOwner = true;
    manager.modules.find((module) => module.code === 'ACC')!.enabled = false;
    expect(canRunRetailOperation(manager, 'createOpening')).toBe(false);
  });
  it('keeps customer feature restrictions effective for owner actions', () => {
    const owner = access({ isOwner: true, modules: [{ code: 'SAL', enabled: true, name: '', source: 'plan', features: [{ feature_code: 'sal.customers', name: '', enabled: false, source: 'override' }] }] });
    expect(canRunRetailOperation(owner, 'createCustomer')).toBe(false);
  });
  it('separates customer and service reading from editing and importing', () => {
    const reader = access({
      modules: [{ code: 'SAL', enabled: true, name: '', source: 'plan', features: [] }],
      permissions: new Set(['store:party:read', 'store:service:read']),
    });
    expect(canRunRetailOperation(reader, 'updateCustomer')).toBe(false);
    expect(canRunRetailOperation(reader, 'importCustomers')).toBe(false);
    expect(canRunRetailOperation(reader, 'createService')).toBe(false);
    reader.permissions.add('store:party:update');
    reader.permissions.add('store:service:create');
    expect(canRunRetailOperation(reader, 'updateCustomer')).toBe(true);
    expect(canRunRetailOperation(reader, 'createService')).toBe(true);
  });
  it('does not turn treasury read access into receipt or payment creation', () => {
    const reader = access({ modules: [{ code: 'SAL', enabled: true, name: '', source: 'plan', features: [] }, { code: 'TREASURY', enabled: true, name: '', source: 'plan', features: [] }], permissions: new Set(['treasury:read', 'treasury:receipt:create']) });
    expect(canUseRetailArea(reader, 'payments')).toBe(true);
    expect(canRunRetailOperation(reader, 'createReceipt')).toBe(true);
    expect(canRunRetailOperation(reader, 'createPayment')).toBe(false);
  });
  it('keeps treasury feature restrictions effective for owner writes while allowing historical reads', () => {
    const owner = access({ isOwner: true, modules: [{ code: 'SAL', enabled: true, name: '', source: 'plan', features: [] }, { code: 'TREASURY', enabled: true, name: '', source: 'plan', features: [{ feature_code: 'tre.payments', name: '', enabled: false, source: 'override' }] }] });
    expect(canUseRetailArea(owner, 'payments')).toBe(true);
    expect(canRunRetailOperation(owner, 'createPayment')).toBe(false);
    expect(canRunRetailOperation(owner, 'createReceipt')).toBe(true);
  });
  it('requires purchase permissions, modules and customer access without granting inventory privileges to a cashier', () => {
    const owner = access({ isOwner: true, modules: ['SAL', 'INV', 'ACC'].map((code) => ({ code, enabled: true, name: '', source: 'plan' as const, features: [] })) });
    expect(canRunRetailOperation(owner, 'createPurchase')).toBe(true);
    owner.modules.find((m) => m.code === 'SAL')!.features = [{ feature_code: 'sal.invoices', name: '', enabled: false, source: 'override' }];
    expect(canRunRetailOperation(owner, 'createPurchase')).toBe(false);
    expect(canRunRetailOperation(access(), 'createPurchase')).toBe(false);
  });
});
