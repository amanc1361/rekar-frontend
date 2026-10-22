import type { EntitlementModule } from '@/features/subscription/api';

export const RETAIL_AREAS = {
  invoices: { label: 'فاکتورها و برگشت‌ها', path: 'invoices', module: 'SAL', permissions: ['store:sale:read', 'store:purchase:read', 'store:proforma:read'], feature: 'sal.invoices' },
  services: { label: 'خدمات و دستمزد', path: 'services', module: 'SAL', permissions: ['store:service:read'], feature: 'sal.services' },
  partyReports: { label: 'حساب مشتری و فروشنده', path: 'party-reports', module: 'SAL', permissions: ['store:party_report:read', 'store:customer_analytics:read'], feature: 'sal.customers' },
  salesReports: { label: 'فروش، خرید و سود', path: 'sales-reports', module: 'SAL', permissions: ['store:sales_report:read', 'store:purchase_report:read', 'store:service_report:read', 'store:profit_report:read'], feature: 'sal.reports' },
  printTemplates: { label: 'ظاهر فاکتور و چاپ', path: 'print-templates', module: 'SAL', permissions: ['store:sale:read', 'store:purchase:read', 'store:proforma:read', 'store:print_template:manage'] },
  sales: { label: 'صندوق فروش', path: 'sales', module: 'STOREFRONT', permissions: ['store:pos:sell'] },
  registers: { label: 'صندوق‌های فروش', path: 'registers', module: 'STOREFRONT', permissions: ['store:pos:manage'], feature: 'sto.registers' },
  shifts: { label: 'شیفت‌ها', path: 'shifts', module: 'STOREFRONT', permissions: ['store:pos:sell', 'store:pos:report'] },
  reports: { label: 'گزارش دخل', path: 'reports', module: 'STOREFRONT', permissions: ['store:pos:report'] },
  accounts: { label: 'حساب‌های دریافت', path: 'accounts', module: 'TREASURY', permissions: ['treasury:read'] },
  products: { label: 'کالا و قیمت', path: 'products', module: 'INV', permissions: ['inv:product:read'] },
  customers: { label: 'طرف حساب‌ها', path: 'customers', module: 'SAL', permissions: ['store:party:read'], feature: 'sal.customers' },
  inventory: { label: 'موجودی اولیه و رسیدها', path: 'inventory', module: 'INV', permissions: ['inv:document:read'] },
  purchases: { label: 'خرید کالا', path: 'purchases', module: 'SAL', permissions: ['store:purchase:read'], feature: 'sal.invoices' },
  receipts: { label: 'دریافت پول', path: 'receipts', module: 'TREASURY', permissions: ['treasury:read'] },
  payments: { label: 'پرداخت پول', path: 'payments', module: 'TREASURY', permissions: ['treasury:read'] },
} satisfies Record<string, { label: string; path: string; module: string; permissions: string[]; feature?: string }>;
export type RetailArea = keyof typeof RETAIL_AREAS;
export type RetailAccess = { isOwner: boolean; permissions: Set<string>; modules: EntitlementModule[]; activeSubscriptions: number };

const OPERATIONS = {
  createProduct: { area: 'products', permissions: ['inv:product:create'] },
  updatePrice: { area: 'products', permissions: ['inv:product:update'] },
  createCustomer: { area: 'customers', permissions: ['store:party:create'] },
  updateCustomer: { area: 'customers', permissions: ['store:party:update'] },
  importCustomers: { area: 'customers', permissions: ['store:party:create'] },
  createService: { area: 'services', permissions: ['store:service:create'] },
  updateService: { area: 'services', permissions: ['store:service:update'] },
  createOpening: { area: 'inventory', permissions: ['inv:document:create', 'inv:product:read', 'inv:warehouse:read', 'acc:fiscal_year:read'] },
  finalizeOpening: { area: 'inventory', permissions: ['inv:document:confirm'] },
  createPurchase: { area: 'purchases', permissions: ['store:purchase:create', 'inv:warehouse:read', 'store:party:read', 'acc:fiscal_year:read'] },
  createReceipt: { area: 'receipts', permissions: ['treasury:receipt:create'] },
  createPayment: { area: 'payments', permissions: ['treasury:payment:create'] },
} satisfies Record<string, { area: RetailArea; permissions: string[] }>;
export type RetailOperation = keyof typeof OPERATIONS;

export function canRunRetailOperation(access: RetailAccess, operation: RetailOperation): boolean {
  const rule = OPERATIONS[operation];
  if (!canUseRetailArea(access, rule.area)) return false;
  if (operation === 'createOpening' && !canUseRetailArea(access, 'products')) return false;
  if (operation === 'createOpening' && !access.modules.some((module) => module.code === 'ACC' && module.enabled)) return false;
  if (operation === 'createPurchase' && (!canUseRetailArea(access, 'customers') || !['INV', 'ACC'].every((code) => access.modules.some((module) => module.code === code && module.enabled)))) return false;
  const feature = operation === 'createReceipt' ? 'tre.receipts' : operation === 'createPayment' ? 'tre.payments' : '';
  if (feature && access.modules.find((module) => module.code === 'TREASURY')?.features?.some((f) => f.feature_code === feature && !f.enabled)) return false;
  return access.isOwner || access.permissions.has('*') || rule.permissions.every((permission) => access.permissions.has(permission));
}

export function retailPilotEnabled(tenantId: string, configuration: string | undefined): boolean {
  // Explicit tenant allowlist only: an empty value never enables a rollout for everyone.
  return (configuration ?? '').split(',').map((id) => id.trim().toLowerCase()).filter(Boolean).includes(tenantId.toLowerCase());
}

export function canUseRetail(access: RetailAccess): boolean {
  return access.activeSubscriptions > 0 && access.modules.some((m) => m.enabled && ['SAL', 'STOREFRONT'].includes(m.code));
}

export function canUseRetailArea(access: RetailAccess, area: RetailArea): boolean {
  if (!canUseRetail(access)) return false;
  const requirement: { module: string; permissions: string[]; feature?: string } = RETAIL_AREAS[area];
  const module = access.modules.find((m) => m.code === requirement.module);
  if (!module?.enabled) return false;
  if (requirement.feature && module.features?.some((f) => f.feature_code === requirement.feature && !f.enabled)) return false;
  return access.isOwner || access.permissions.has('*') || requirement.permissions.some((p) => access.permissions.has(p));
}

export function retailBase(tenantId: string) { return `/retail/${tenantId}`; }
