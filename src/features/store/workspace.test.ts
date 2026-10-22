import { describe, expect, it } from 'vitest';
import { storeWorkspacePath } from './workspace';

describe('store workspace paths', () => {
  it('keeps shared screens inside the selected workspace', () => {
    expect(storeWorkspacePath('t1', 'invoices/sale/1', false)).toBe('/tenants/t1/store/invoices/sale/1');
    expect(storeWorkspacePath('t1', 'invoices/sale/1', true)).toBe('/retail/t1/invoices/sale/1');
    expect(storeWorkspacePath('t1', 'parties/p1', true)).toBe('/retail/t1/customers/p1');
  });
});
