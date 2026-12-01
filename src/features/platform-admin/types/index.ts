export type AdminUser = {
  id: string;
  username: string;
  full_name: string;
};

export type DashboardStats = {
  total_users: number;
  verified_users: number;
  total_tenants: number;
  active_subscriptions: number;
  total_revenue: number;
  new_contact_messages: number;
  users_this_month: number;
  revenue_this_month: number;
  trial_subscriptions: number;
  expired_subscriptions: number;
  expiring_soon: number;
  tenants_this_month: number;
  revenue_trend: { month: string; revenue: number }[];
};

export type AdminUserListItem = {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  is_verified: boolean;
  is_active: boolean;
  tenant_count: number;
  last_login_at: string | null;
  created_at: string;
};

export type AdminSubscriptionItem = {
  id: string;
  tenant_id: string;
  tenant_name: string;
  plan_name: string;
  status: string;
  amount: number;
  starts_at: string | null;
  expires_at: string | null;
  created_at: string;
};

export type ContactStatus = 'new' | 'read' | 'replied' | 'archived';

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: ContactStatus;
  admin_note: string;
  created_at: string;
};

export type ListResult<T> = { data: T[]; total: number };

export type AdminTenantListItem = {
  id: string;
  name: string;
  subdomain: string;
  owner_name: string;
  owner_phone: string;
  is_active: boolean;
  user_count: number;
  plan_name: string;
  sub_status: string;
  expires_at: string | null;
  created_at: string;
};

export type AdminTenantDetail = {
  id: string;
  owner_id: string;
  name: string;
  legal_name: string;
  national_id: string;
  tax_id: string;
  subdomain: string;
  is_active: boolean;
  owner_name: string;
  owner_phone: string;
  owner_email: string;
  user_count: number;
  plan_name: string;
  sub_status: string;
  expires_at: string | null;
  created_at: string;
  invoice_count: number;
  product_count: number;
  customer_count: number;
};

export type AdminModule = {
  code: string;
  name: string;
  description: string;
  sort_order: number;
  is_active: boolean;
  final_price: number;
};

// ── کنترل نمایش ماژول/زیرمجموعه per-tenant ──
export type EffectiveFeature = {
  feature_code: string;
  name: string;
  enabled: boolean;
  source: 'plan' | 'override' | 'default_off' | 'global_off';
};

export type EffectiveModule = {
  code: string;
  name: string;
  enabled: boolean;
  source: 'plan' | 'override' | 'default_off' | 'global_off';
  features: EffectiveFeature[];
};

export type TenantOverride = {
  id: string;
  tenant_id: string;
  module_code: string;
  feature_code: string;
  is_enabled: boolean;
  note: string;
};

export type ModuleFeature = {
  id: string;
  module_code: string;
  feature_code: string;
  name: string;
  description: string;
  sort_order: number;
  is_active: boolean;
  final_price: number;
};

export type PlanItem = {
  id: string;
  code: string;
  name: string;
  description: string;
  duration_days: number;
  price_irr: number;
  discount_percent: number;
  final_price: number;
  is_active: boolean;
  modules: string[];
  features: string[];
  max_users: number;
  limits: Record<string, unknown>;
  display_order: number;
  created_at: string;
};

// ── حذف دائم داده‌های شرکت ──
export type PurgeDomain = { code: string; name: string };

export type FiscalYearItem = {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: string;
  entry_count: number;
};

export type PurgeResult = {
  full_reset: boolean;
  total_rows: number;
  by_table: Record<string, number>;
};

export type PurgeInput = {
  fiscal_year_id?: string;
  domains: string[];
  full_reset: boolean;
  confirm: string;
};

export type PlanInput = {
  code?: string;
  name: string;
  description: string;
  duration_days: number;
  price_irr: number;
  discount_percent: number;
  is_active: boolean;
  modules: string[];
  features: string[];
  max_users: number;
  display_order: number;
};

// ── قیمت‌گذاری ماژولی ────────────────────────────────────────────

export type ModulePrice = {
  code: string;
  name: string;
  description: string;
  monthly_price: string;
  /** تخفیف ثابت ماژول (درصد) */
  discount_percent: string;
  is_core: boolean;
  is_purchasable: boolean;
  requires: string[];
  sort_order: number;
};

export type BillingPeriodItem = {
  code: string;
  name: string;
  months: number;
  price_factor: string;
  discount_percent: string;
};

export type VATSettings = { enabled: boolean; rate_percent: string };
export type BillingCatalog = { modules: ModulePrice[]; periods: BillingPeriodItem[]; vat: VATSettings };

export type QuoteLine = {
  module_code: string;
  module_name: string;
  unit_price: string;
  line_total: string;
  module_discount: string;
  is_core: boolean;
  /** به‌خاطر وابستگی خودکار اضافه شده */
  auto_added: boolean;
};

export type BillingQuote = {
  lines: QuoteLine[];
  period_code: string;
  period_name: string;
  months: number;
  subtotal: string;
  total: string;
  monthly_equivalent: string;
  discount_percent: string;
  vat_enabled: boolean;
  vat_rate_percent: string;
  vat_amount: string;
};

export type ModuleSubscription = {
  module_code: string; module_name: string; expires_at: string | null;
  is_active: boolean; is_trial: boolean; cancelled_at: string | null;
};
