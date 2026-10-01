/**
 * تایپ‌های API — مطابق با backend Go
 * این فایل single source of truth برای ساختار پاسخ‌ها است.
 */

export type User = {
  id: string;
  phone: string;
  email: string | null;
  full_name: string;
  avatar_url: string | null;
  is_verified: boolean;
  created_at: string; // ISO 8601
};

export type AuthTokens = {
  access_token: string;
  refresh_token: string;
  access_expires_in: number;
  refresh_expires_in: number;
  token_type: string;
};

export type AuthResponse = {
  user: User;
  tokens: AuthTokens;
};

export type RegisterResponse = {
  user_id: string;
  phone: string;
  message: string;
  expires_in: number;
};

export type OTPResponse = {
  message: string;
  expires_in: number;
};

export type VerifyResetOTPResponse = {
  reset_token: string;
  expires_in: number;
  message: string;
};

// ── Tenant types ─────────────────────────────────────────────────

export type Tenant = {
  id: string;
  owner_id: string;
  name: string;
  legal_name: string | null;
  national_id: string | null;
  tax_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  logo_url : string | null;
  subdomain?: string | null;
  business_type?: 'retail' | 'service' | 'company' | 'manufacturing';
  ui_mode?: 'simple' | 'full';
  onboarding_completed_at?: string | null;
};

export type TenantSettings = {
  base_currency_code: string;
  fiscal_year_start: number;
  date_format: string;
  language: string;
  timezone: string;
  decimal_places: number;
};

export type TenantWithDetails = {
  tenant: Tenant;
  settings: TenantSettings;
  is_owner: boolean;
  active_modules: string[];
  active_fiscal_year: FiscalYear | null;
};

export type FiscalYear = {
  id: string;
  tenant_id: string;
  name: string;
  start_date: string;
  end_date: string;
  status: 'open' | 'closed' | 'archived';
  closed_at: string | null;
  created_at: string;
};

export type TenantMember = {
  id: string;
  user_id: string;
  full_name: string;
  email: string | null;
  phone: string;
  avatar_url: string | null;
  is_owner: boolean;
  is_active: boolean;
  joined_at: string;
};

/** دعوت‌نامه عضویت — token/accept_path فقط برای دعوت‌های در انتظار مقدار دارند */
export type TenantInvitation = {
  id: string;
  tenant_id: string;
  phone?: string;
  email?: string;
  full_name?: string;
  channel: string;
  token?: string;
  accept_path?: string;
  expires_at: string;
  accepted_at?: string | null;
  revoked_at?: string | null;
  created_at: string;
};

/** وضعیت مصرف/سقف کاربران اشتراک — limit<=0 یعنی نامحدود */
export type SeatUsage = {
  used: number;
  limit: number;
  unlimited: boolean;
  available: boolean;
};

/** ورودی ساخت مستقیم کاربر توسط مالک (با رمز عبور) */
export type CreateMemberInput = {
  full_name: string;
  phone?: string;
  email?: string;
  password: string;
};

// ── RBAC types ───────────────────────────────────────────────────

export type Role = {
  id: string;
  tenant_id: string | null;       // null = system role
  name: string;
  description: string;
  is_system: boolean;
  created_at: string;
};

export type Permission = {
  id: string;
  code: string;                    // 'acc:journal:create'
  module_code: string;             // 'ACC'
  resource: string;                // 'journal'
  action: string;                  // 'create'
  description: string;
};

export type RoleDetail = Role & {
  permissions: Permission[];
};

export type MemberRoles = {
  roles: Role[];
  permissions: Permission[];
};


// ════════════════════════════════════════════════════════════
// Accounting Module Types
// ════════════════════════════════════════════════════════════

export type AccountType =
  | 'asset' | 'liability' | 'equity' | 'revenue' | 'expense'
  | 'contra_asset' | 'contra_revenue'
  | 'control'      // گروه ۸ — حساب‌های کنترلی
  | 'memorandum';  // گروه ۹ — حساب‌های انتظامی

export type AccountNature = 'debit' | 'credit';

export type LedgerAccount = {
  id: string;
  parent_id: string | null;
  code: string;
  name: string;
  description: string;
  account_type: AccountType;
  nature: AccountNature;
  level: number;
  path: string;
  is_postable: boolean;
  /** فقط گروه‌ها — ثابت و غیرقابل تغییر */
  is_system: boolean;
  /** فقط کل: ۱ بدون ماهیت، ۲ مانده بدهکار، ۳ مانده بستانکار */
  atr: 1 | 2 | 3 | null;
  /** ساخته‌ی برنامه — به کاربر نشان داده نمی‌شود؛ پیش از ویرایش/حذف هشدار */
  rsv: boolean;
  is_active: boolean;
  required_dimensions: string[];
  allowed_dimensions: string[];
  currency_code: string;
  created_at: string;
  updated_at: string;
};

export type AccountTreeNode = LedgerAccount & {
  children: AccountTreeNode[];
};

export type DimensionType = {
  id: string;
  code: string;
  name: string;
  is_system: boolean;
  sort_order: number;
};

export type FloatingSub = {
  id: string;
  dimension_type_id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  metadata: Record<string, unknown>;
  created_at: string;
};

export type JournalStatus = 'draft' | 'temp' | 'final' | 'voided';

export type JournalSource =
  | 'manual' | 'auto' | 'aggregated' | 'copy'
  | 'reversal' | 'closing' | 'opening' | 'event';

/** تفصیلی یک ردیف سند. کد کامل = «کد معین ردیف-کد تفصیلی». */
export type LineTafsili = {
  id: string;
  type_id: number;
  code: string; // هفت رقم
  name: string;
};

/** سرفصل تفصیلی (سطح چهارم کدینگ) */
export type Tafsili = {
  id: string;
  type_id: number;
  type_name: string;
  moen_id: string | null; // فقط برای تفصیلی وابسته (type_id = 0)
  moen_code: string;
  moen_name: string;
  code: string;
  name: string;
  rsv: boolean; // ساخته‌ی برنامه — ویرایش/حذف نیازمند هشدار
  is_active: boolean;
  created_at: string;
};

export type TafsiliType = { id: number; name: string };

/** کد کامل تفصیلی در بافت یک معین */
export const fullTafsiliCode = (moenCode: string, tafsiliCode: string) =>
  moenCode ? `${moenCode}-${tafsiliCode}` : tafsiliCode;

export type JournalLine = {
  id: string;
  line_no: number;
  account_id: string;
  description: string;
  debit: string;        // decimal as string
  credit: string;
  currency_code: string;
  fc_amount: string;
  exchange_rate: string;
  tafsilis: LineTafsili[];
};

export type JournalEntry = {
  id: string;
  fiscal_year_id: string;
  document_number: number;
  journal_number: number | null;
  reference_number: string;
  entry_date: string;     // YYYY-MM-DD
  description: string;
  status: JournalStatus;
  source: JournalSource;
  source_ref: string | null;
  total_debit: string;
  total_credit: string;
  is_balanced: boolean;
  locked: boolean;
  lines: JournalLine[];
  created_at: string;
  created_by: string;
  posted_at: string | null;
  posted_by: string | null;
  voided_at: string | null;
  void_reason: string;
  // soft delete
  deleted_at?: string | null;
  deleted_by?: string | null;
  /** فقط برای سند خودکار موتور ثبت سند؛ ویرایش و حذف آن در حسابداری فقط با تأیید صریح کاربر */
  posting_source?: {
    document_type_title: string;
    module: string;
    document_type: string;
    document_id: string;
    document_number: string;
    revision?: number;
  };
  delete_reason?: string;
};

export type FiscalYearAccounting = {
  id: string;
  name: string;
  description?: string | null;
  start_date: string;
  end_date: string;
  status: 'open' | 'closing' | 'closed' | 'archived';
  // Closing workflow links
  closing_revenue_expense_entry_id?: string | null;
  closing_profit_loss_entry_id?: string | null;
  closing_balance_sheet_entry_id?: string | null;
  opening_entry_id?: string | null;
  revenue_expense_closed_at?: string | null;
  profit_loss_transferred_at?: string | null;
  balance_sheet_closed_at?: string | null;
  opening_entry_created_at?: string | null;
};


// ════════════════════════════════════════════════════════════
// Accounting Module — Phase 2 Types
// ════════════════════════════════════════════════════════════

export type TemplateLine = {
  account_code: string;
  side: 'debit' | 'credit';
  amount_expr: string;
  description_expr: string;
  tafsili_codes: string[]; // کد تفصیلی‌های پیش‌فرض
};


export type TemplateVariable = {
  key: string;
  label: string;
  type: 'number' | 'text' | 'date';
  required: boolean;
  default: string;
};

export type EntryTemplate = {
  id: string;
  name: string;
  description: string;
  is_active: boolean;
  template_data: TemplateLine[];
  variables: TemplateVariable[];
  created_at: string;
};

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type RecurringEntry = {
  id: string;
  template_id: string;
  name: string;
  frequency: RecurringFrequency;
  day_of_month: number | null;
  day_of_week: number | null;
  start_date: string;
  end_date: string | null;
  last_run_date: string | null;
  next_run_date: string | null;
  is_active: boolean;
  variable_values: Record<string, string>;
};

export type AggregationPeriod = 'daily' | 'weekly' | 'monthly';

export type AggregateResult = {
  aggregate_entry: JournalEntry;
  source_count: number;
  total_amount: string;
};

export type RunDueResult = {
  recurring_id: string;
  name: string;
  journal_id: string | null;
  success: boolean;
  error: string;
};

export type RunDueResponse = {
  results: RunDueResult[];
  total_run: number;
  successful: number;
  failed: number;
};


// ════════════════════════════════════════════════════════════
// Accounting Module — Phase 3 Reports Types
// ════════════════════════════════════════════════════════════

export type TrialBalanceRow = {
  account_id: string;
  account_code: string;
  account_name: string;
  account_type: AccountType;
  opening_debit: string;
  opening_credit: string;
  period_debit: string;
  period_credit: string;
  closing_debit: string;
  closing_credit: string;
  opening_balance_debit: string;
  opening_balance_credit: string;
  closing_balance_debit: string;
  closing_balance_credit: string;
  account_level: number; // ۰ طبقه … ۳ معین
};

export type TrialBalanceReport = {
  rows: TrialBalanceRow[];
  total_opening_debit: string;
  total_opening_credit: string;
  total_period_debit: string;
  total_period_credit: string;
  total_closing_debit: string;
  total_closing_credit: string;
  is_balanced: boolean;
  total_opening_balance_debit: string;
  total_opening_balance_credit: string;
  total_closing_balance_debit: string;
  total_closing_balance_credit: string;
};

export type GLRow = {
  entry_id: string;
  document_number: number;
  journal_number: number | null;
  entry_date: string;
  entry_description: string;
  line_description: string;
  debit: string;
  credit: string;
  running_balance: string;
};

export type GLReport = {
  account_id: string;
  account_code: string;
  account_name: string;
  opening_balance: string;
  rows: GLRow[];
  total_debit: string;
  total_credit: string;
  closing_balance: string;
};

export type JLLine = {
  line_no: number;
  account_code: string;
  account_name: string;
  description: string;
  debit: string;
  credit: string;
  dimensions_label: string;
};

export type JLRow = {
  entry_id: string;
  document_number: number;
  journal_number: number | null;
  entry_date: string;
  description: string;
  status: JournalStatus;
  total_debit: string;
  total_credit: string;
  lines: JLLine[];
};

export type SLRow = {
  entry_id: string;
  document_number: number;
  journal_number: number | null;
  entry_date: string;
  entry_description: string;
  line_description: string;
  debit: string;
  credit: string;
  running_balance: string;
};

export type SLGroup = {
  group_key: string;
  group_label: string;
  opening_balance: string;
  rows: SLRow[];
  total_debit: string;
  total_credit: string;
  closing_balance: string;
};

export type SLReport = {
  account_id: string;
  account_code: string;
  account_name: string;
  group_by: string;
  groups: SLGroup[];
};

// Floating Sub Ledger — کارت حساب تفصیل شناور (ریز هر تفصیل)
export type FSLRow = {
  entry_id: string;
  document_number: number;
  journal_number: number | null;
  entry_date: string;
  entry_description: string;
  line_description: string;
  account_code: string;
  account_name: string;
  debit: string;
  credit: string;
  running_balance: string;
};

export type FSLReport = {
  floating_sub_id: string;
  sub_code: string;
  sub_name: string;
  dimension_type: string;
  opening_balance: string;
  rows: FSLRow[];
  total_debit: string;
  total_credit: string;
  closing_balance: string;
};

export type BSItem = {
  account_code: string;
  account_name: string;
  level: number;
  balance: string;
  children: BSItem[];
  compare_balance?: string | null;
  variance?: string | null;
  variance_percent?: string | null;
};

export type BalanceSheetReport = {
  as_of_date: string;
  assets: BSItem[];
  liabilities: BSItem[];
  equity: BSItem[];
  total_assets: string;
  total_liabilities: string;
  total_equity: string;
  net_income_of_period: string;
  is_balanced: boolean;
  compare_date?: string | null;
  compare_label?: string;
  compare_total_assets?: string | null;
  compare_total_liabilities?: string | null;
  compare_total_equity?: string | null;
  compare_net_income?: string | null;
};

export type PnLItem = {
  account_code: string;
  account_name: string;
  level: number;
  amount: string;
  children: PnLItem[];
  compare_amount?: string;
  variance?: string;
  variance_percent?: string;
};

export type PnLReport = {
  from_date: string;
  to_date: string;
  revenues: PnLItem[];
  expenses: PnLItem[];
  total_revenue: string;
  total_expense: string;
  net_income: string;
  is_comparative?: boolean;
  compare_from_date?: string;
  compare_to_date?: string;
  compare_total_revenue?: string;
  compare_total_expense?: string;
  compare_net_income?: string;
};

export type AccountBrowseNode = {
  account_id: string;
  account_code: string;
  account_name: string;
  account_type: AccountType;
  level: number;
  parent_id: string | null;
  opening_debit: string;
  opening_credit: string;
  period_debit: string;
  period_credit: string;
  closing_debit: string;
  closing_credit: string;
  net_balance: string;
  children: AccountBrowseNode[];
};


// ════════════════════════════════════════════════════════════
// Inventory Module Types
// ════════════════════════════════════════════════════════════

/** نُه نوع موجودی انبار. خدمات در انبار تعریف نمی‌شوند (بعداً در ماژول فروشگاه) */
export type ProductType =
  | 'goods' | 'finished_goods' | 'semi_finished' | 'raw_material' | 'supplies'
  | 'spare_parts' | 'consigned_out' | 'consigned_in' | 'other_inventory';

export type ProductCategory = {
  id: string;
  parent_id: string | null;
  /** کد گروه — پیشوند کدگذاری خودکار کالاها */
  code?: string;
  name: string;
  description: string;
  path: string;
  level: number;
  is_active: boolean;
  created_at: string;
};

export type Product = {
  id: string;
  category_id: string | null;
  code: string;
  /** جمع موجودی همه‌ی انبارها — فقط در فهرست کالاها */
  stock_quantity?: string;
  name: string;
  description: string;
  product_type: ProductType;
  base_unit: string;
  track_stock: boolean;
  tracking_mode: 'none' | 'batch' | 'serial';
  max_stock_level: string | null;
  reorder_point: string | null;
  barcode: string;
  image_url: string;
  tax_rate: string;
  inventory_account_id: string | null;
  cogs_account_id: string | null;
  revenue_account_id: string | null;
  is_active: boolean;
  created_at: string;
  units?: ProductUnit[];
  pricing_mode?: PricingMode;
  base_price?: string;
  pricing_unit_label?: string;
  options?: ProductOption[];
  parent_product_id?: string | null;
  has_variants?: boolean;
  variant_attrs?: Record<string, string>;
  variant_label?: string;
  variants?: Product[];
  production_mode?: 'none' | 'on_order' | 'manual';
  mto_quantity_source?: 'quantity' | 'base_units';
};

export type ProductUnit = {
  id: string;
  unit_name: string;
  conversion_to_base: string;
  barcode: string;
  is_active: boolean;
};

export type Warehouse = {
  id: string;
  code: string;
  name: string;
  description: string;
  address: string;
  keeper_name: string;
  phone: string;
  is_default: boolean;
  is_active: boolean;
  created_at: string;
};

// ── بچ/سری ساخت و انقضا ──────────────────────────────────────
export type InventoryBatch = {
  id: string;
  product_id: string;
  warehouse_id: string;
  batch_number: string;
  manufacture_date: string | null;
  expiry_date: string | null;
  quantity: string;
  unit_cost: string;
  is_active: boolean;
};

export type SerialStatus = 'in_stock' | 'sold' | 'returned' | 'defective' | 'reserved';

export type InventorySerial = {
  id: string;
  product_id: string;
  warehouse_id: string | null;
  serial_number: string;
  status: SerialStatus;
  batch_id: string | null;
  unit_cost: string;
  sold_at: string | null;
  note: string;
};

// ── انبارگردانی ──────────────────────────────────────────────
export type StockCountStatus = 'draft' | 'counting' | 'completed' | 'cancelled';

export type StockCountLine = {
  id: string;
  variant_id: string;
  product_name: string;
  /** برچسب گونه («مشکی / M»)؛ کالای ساده خالی */
  variant_label?: string;
  product_code: string;
  system_quantity: string;
  counted_quantity: string | null;
  variance: string;
  unit_cost: string;
  note: string;
};

export type StockCount = {
  id: string;
  warehouse_id: string;
  count_number: string;
  count_date: string;
  status: StockCountStatus;
  description: string;
  created_at: string;
  lines?: StockCountLine[];
};

export type StockBalance = {
  variant_id: string;
  product_id: string;
  product_code: string;
  product_name: string;
  /** برچسب گونه («مشکی / M»)؛ کالای ساده خالی */
  variant_label?: string;
  base_unit: string;
  warehouse_id: string;
  warehouse_name: string;
  quantity: string;
  /** فقط برای کاربر با مجوز حسابداری؛ برای بقیه در پاسخ سرور نیست */
  avg_cost?: string;
  total_value?: string;
  reorder_point: string | null;
};

export type InvDocType =
  | 'receipt'
  | 'issue'
  | 'transfer'
  | 'adjustment_in'
  | 'adjustment_out'
  | 'return_in'
  | 'return_out'
  | 'opening';

export type InvDocStatus = 'draft' | 'confirmed' | 'voided';

export type DocumentLine = {
  id: string;
  line_no: number;
  variant_id: string;
  /** از view گونه (فقط خواندنی) */
  product_code?: string;
  product_name?: string;
  base_unit?: string;
  quantity: string;
  unit_cost: string;
  total_cost: string;
  description: string;
};

export type InventoryDocument = {
  id: string;
  fiscal_year_id: string;
  document_type: InvDocType;
  document_number: number;
  status: InvDocStatus;
  document_date: string;
  source_warehouse_id: string | null;
  destination_warehouse_id: string | null;
  reference: string;
  counterparty_id: string | null;
  counterparty_account_id: string | null;
  description: string;
  journal_entry_id: string | null;
  reversal_journal_entry_id: string | null;
  confirmed_at: string | null;
  created_at: string;
  created_by: string;
  lines: DocumentLine[];
};

export type StockMovement = {
  id: string;
  document_id: string;
  movement_type: string;
  movement_date: string;
  variant_id: string;
  warehouse_id: string;
  quantity: string;
  unit_cost?: string;
  total_cost?: string;
  balance_after_qty: string;
  balance_after_value?: string;
  avg_cost_after?: string;
  created_at: string;
};

// ── Inventory Settings ─────────────────────────────────────────

export type InventorySettings = {
  tenant_id: string;
  default_inventory_account_id: string | null;
  default_cogs_account_id: string | null;
  default_revenue_account_id: string | null;
  default_purchase_payable_account_id: string | null;
  default_sales_receivable_account_id: string | null;
  default_cash_account_id: string | null;
  default_inventory_gain_account_id: string | null;
  default_inventory_loss_account_id: string | null;
  auto_post_journal: boolean;
  require_counterparty: boolean;
  allow_negative_stock: boolean;
  updated_at: string;
};

// ════════════════════════════════════════════════════════════
// Sales Module Types
// ════════════════════════════════════════════════════════════

export type CustomerType = 'person' | 'company';

export type Customer = {
  id: string;
  code: string;
  name: string;
  customer_type: CustomerType;
  phone: string;
  email: string;
  address: string;
  postal_code: string;
  city: string;
  national_id: string;
  tax_id: string;
  economic_code: string;
  credit_limit: string;
  payment_terms_days: number;
  receivable_account_id: string | null;
  floating_sub_id: string | null;
  is_active: boolean;
  notes: string;
  latitude: string | null;
  longitude: string | null;
  created_at: string;
  updated_at: string;
};

export type SalesDocType = 'quote' | 'order' | 'invoice' | 'return';
export type SalesDocStatus = 'draft' | 'confirmed' | 'invoiced' | 'voided';

export type SalesDocLine = {
  id: string;
  line_no: number;
  product_id: string;
  quantity: string;
  unit_price: string;
  discount_pct: string;
  discount_amount: string;
  tax_rate: string;
  tax_amount: string;
  line_subtotal: string;
  line_total: string;
  description: string;
  // Phase 1
  base_unit_price?: string;
  item_discount_type?: string;
  item_discount_value?: string;
  item_discount_amount?: string;
  unit_name?: string;
  unit_quantity?: string;
  conversion_factor?: string;
  options_snapshot?: string;
  options_summary?: string;
};

export type SalesDocument = {
  id: string;
  fiscal_year_id: string;
  document_type: SalesDocType;
  document_number: number;
  status: SalesDocStatus;
  document_date: string;
  due_date: string | null;
  customer_id: string;
  warehouse_id: string | null;
  reference: string;
  description: string;
  parent_document_id: string | null;
  subtotal: string;
  discount_amount: string;
  overall_discount: string;
  overall_discount_pct: string;
  tax_amount: string;
  total_amount: string;
  paid_amount: string;
  journal_entry_id: string | null;
  inventory_doc_id: string | null;
  reversal_journal_entry_id: string | null;
  // Phase 1
  price_list_id?: string | null;
  doc_discount_type?: string;
  doc_discount_value?: string;
  doc_discount_amount?: string;
  coupon_id?: string | null;
  coupon_discount_amount?: string;
  total_discount_amount?: string;
  lines: SalesDocLine[];
  created_at: string;
  settlement_method?: 'credit' | 'cash' | 'card' | 'transfer';
  settlement_account_id?: string | null;
  auto_payment_id?: string | null;
};

export type PaymentMethod = 'cash' | 'card' | 'cheque' | 'bank_transfer' | 'online';

export type SalesPayment = {
  id: string;
  fiscal_year_id: string;
  payment_number: number;
  payment_date: string;
  customer_id: string;
  sales_document_id: string | null;
  method: PaymentMethod;
  amount: string;
  reference: string;
  description: string;
  cash_account_id: string | null;
  journal_entry_id: string | null;
  reversal_journal_entry_id: string | null;
  status: SalesDocStatus;
  created_at: string;
};

export type SalesSettings = {
  tenant_id: string;
  default_warehouse_id: string | null;
  default_receivable_account_id: string | null;
  default_revenue_account_id: string | null;
  default_tax_payable_account_id: string | null;
  default_discount_account_id: string | null;
  default_cash_account_id: string | null;
  // Phase 3.1
  commission_expense_account_id?: string | null;
  commission_payable_account_id?: string | null;
  default_tax_rate: string;
  auto_post_journal: boolean;
  auto_create_inventory_doc: boolean;
  updated_at: string;
};

export type CustomerBalance = {
  total_invoices: string;
  total_paid: string;
  balance: string;
};

// ── Sales Reports ────────────────────────────────────────────

export type SalesSummary = {
  total_invoice_count: number;
  total_sales: string;
  total_receivable: string;
  total_received: string;
  overdue_amount: string;
  overdue_count: number;
  top_customer_name: string;
  top_customer_amount: string;
  customer_count: number;
  active_customer_count: number;
};

export type SalesByPeriodRow = {
  period: string;
  invoice_count: number;
  subtotal: string;
  discount: string;
  tax: string;
  total: string;
  paid_amount: string;
  balance: string;
};

export type TopCustomerRow = {
  customer_id: string;
  customer_code: string;
  customer_name: string;
  invoice_count: number;
  total_amount: string;
  paid_amount: string;
  balance: string;
};

export type TopProductRow = {
  product_id: string;
  product_code: string;
  product_name: string;
  quantity: string;
  revenue: string;
};

export type ReceivablesAgingRow = {
  customer_id: string;
  customer_code: string;
  customer_name: string;
  current: string;
  overdue_1_30: string;
  overdue_31_60: string;
  overdue_61_90: string;
  overdue_90_plus: string;
  total: string;
};

// ── Payment Allocations ──────────────────────────────────────

export type PaymentAllocation = {
  id: string;
  sales_document_id: string;
  amount: string;
  created_at: string;
};

// ── Customer Statement ───────────────────────────────────────

export type StatementEntry = {
  date: string;
  entry_type: 'invoice' | 'payment' | 'return';
  document_id: string;
  document_num: number;
  description: string;
  debit: string;
  credit: string;
  balance: string;
};

export type CustomerStatement = {
  customer_id: string;
  customer_code: string;
  customer_name: string;
  from_date: string;
  to_date: string;
  opening_balance: string;
  total_debit: string;
  total_credit: string;
  closing_balance: string;
  entries: StatementEntry[];
};

// ── Purchases ─────────────────────────────────────────────────────

export type SupplierType = 'person' | 'company';

export type Supplier = {
  id: string;
  code: string;
  name: string;
  supplier_type: SupplierType;
  phone: string;
  email: string;
  address: string;
  postal_code: string;
  city: string;
  national_id: string;
  tax_id: string;
  economic_code: string;
  payment_terms_days: number;
  payable_account_id?: string | null;
  floating_sub_id?: string | null;
  is_active: boolean;
  notes: string;
  created_at: string;
  updated_at: string;
};

export type CreateSupplierInput = {
  code?: string;
  name: string;
  supplier_type?: SupplierType;
  phone?: string;
  email?: string;
  address?: string;
  postal_code?: string;
  city?: string;
  national_id?: string;
  tax_id?: string;
  economic_code?: string;
  payment_terms_days?: number;
  payable_account_id?: string | null;
  notes?: string;
};

export type UpdateSupplierInput = CreateSupplierInput & { is_active: boolean };

export type PurchaseDocType = 'order' | 'invoice' | 'return';
export type PurchaseDocStatus = 'draft' | 'confirmed' | 'invoiced' | 'voided';

export type PurchaseDocLine = {
  id: string;
  line_no: number;
  product_id: string;
  description: string;
  quantity: string;
  unit_price: string;
  discount_pct: string;
  discount_amount: string;
  tax_rate: string;
  tax_amount: string;
  line_total: string;
};

export type PurchaseDocLineInput = {
  product_id: string;
  description?: string;
  quantity: string;
  unit_price: string;
  discount_pct?: string;
  tax_rate?: string;
};

export type PurchaseDocument = {
  id: string;
  tenant_id: string;
  fiscal_year_id: string;
  document_type: PurchaseDocType;
  document_number: number;
  status: PurchaseDocStatus;
  document_date: string;
  due_date?: string | null;
  supplier_id: string;
  warehouse_id?: string | null;
  reference: string;
  description: string;
  parent_document_id?: string | null;
  subtotal: string;
  discount_amount: string;
  overall_discount: string;
  overall_discount_pct: string;
  tax_amount: string;
  total_amount: string;
  paid_amount: string;
  journal_entry_id?: string | null;
  inventory_doc_id?: string | null;
  reversal_journal_entry_id?: string | null;
  confirmed_at?: string | null;
  confirmed_by?: string | null;
  voided_at?: string | null;
  voided_by?: string | null;
  void_reason: string;
  created_at: string;
  created_by: string;
  lines: PurchaseDocLine[];
};

export type CreatePurchaseDocInput = {
  fiscal_year_id: string;
  document_type: PurchaseDocType;
  document_date: string;
  due_date?: string;
  supplier_id: string;
  warehouse_id?: string;
  reference?: string;
  description?: string;
  parent_document_id?: string;
  overall_discount?: string;
  overall_discount_pct?: string;
  lines: PurchaseDocLineInput[];
};

export type PurchasePaymentMethod = 'cash' | 'bank_transfer' | 'card' | 'cheque' | 'other';

export type PurchasePayment = {
  id: string;
  payment_number: number;
  payment_date: string;
  supplier_id: string;
  purchase_document_id?: string | null;
  method: PurchasePaymentMethod;
  amount: string;
  reference: string;
  description: string;
  cash_account_id?: string | null;
  journal_entry_id?: string | null;
  reversal_journal_entry_id?: string | null;
  is_voided: boolean;
  voided_at?: string | null;
  void_reason: string;
  created_at: string;
};

export type PurchasePaymentAllocInput = {
  purchase_document_id: string;
  amount: string;
};

export type CreatePurchasePaymentInput = {
  fiscal_year_id: string;
  payment_date: string;
  supplier_id: string;
  purchase_document_id?: string;
  method: PurchasePaymentMethod;
  amount: string;
  reference?: string;
  description?: string;
  cash_account_id?: string;
  allocations?: PurchasePaymentAllocInput[];
};

export type PurchasesSettings = {
  default_payable_account_id?: string | null;
  default_cash_account_id?: string | null;
  default_purchase_account_id?: string | null;
  default_tax_account_id?: string | null;
  default_warehouse_id?: string | null;
  default_supplier_floating_sub_id?: string | null;
  default_tax_rate: string;
  require_supplier_code: boolean;
};


// ── Purchases Reports ────────────────────────────────────────

export type PurchasesSummary = {
  invoice_count: number;
  total_purchases: string;
  total_payable: string;
  total_paid: string;
  return_count: number;
  total_returns: string;
  order_count: number;
  top_supplier_name: string;
  top_supplier_amount: string;
  as_of_date: string;
};

export type PurchasesByPeriodRow = {
  period: string;
  invoice_count: number;
  subtotal: string;
  discount: string;
  tax: string;
  total: string;
  paid_amount: string;
  balance: string;
};

export type TopSupplierRow = {
  supplier_id: string;
  supplier_code: string;
  supplier_name: string;
  invoice_count: number;
  total_amount: string;
  paid_amount: string;
  balance: string;
};

export type TopPurchasedProductRow = {
  product_id: string;
  product_code: string;
  product_name: string;
  quantity: string;
  total_amount: string;
};

export type PayablesAgingRow = {
  supplier_id: string;
  supplier_code: string;
  supplier_name: string;
  current: string;
  d_30: string;
  d_60: string;
  d_90: string;
  over_90: string;
  total: string;
};

export type SupplierStatementEntry = {
  date: string;
  entry_type: string; // 'invoice' | 'return' | 'payment'
  document_id: string;
  document_num: number;
  description: string;
  debit: string;
  credit: string;
  balance: string;
};

export type SupplierStatement = {
  supplier_id: string;
  supplier_name: string;
  supplier_code: string;
  from_date: string;
  to_date: string;
  opening_balance: string;
  total_debit: string;
  total_credit: string;
  closing_balance: string;
  entries: SupplierStatementEntry[];
};

// ── Treasury ──────────────────────────────────────────────────

export type CashBox = {
  id: string;
  code: string;
  name: string;
  description: string;
  currency_code: string;
  ledger_account_id?: string | null;
  custodian_name: string;
  location: string;
  is_active: boolean;
  is_default: boolean;
  balance?: string;
  created_at: string;
  updated_at: string;
};

export type BankAccountType = 'current' | 'savings' | 'loan' | 'other';

export type BankAccount = {
  id: string;
  code: string;
  name: string;
  description: string;
  bank_name: string;
  branch_name: string;
  branch_code: string;
  account_number: string;
  iban: string;
  card_number: string;
  swift_code: string;
  account_type: BankAccountType;
  currency_code: string;
  ledger_account_id?: string | null;
  holder_name: string;
  opening_balance: string;
  is_active: boolean;
  is_default: boolean;
  notes: string;
  balance?: string;
  created_at: string;
  updated_at: string;
};

export type ChequeDirection = 'received' | 'issued';

export type ChequeStatus =
  | 'in_hand' | 'deposited' | 'cleared' | 'bounced' | 'returned_to_payer'
  | 'drafted' | 'issued' | 'paid' | 'cancelled';

export type Cheque = {
  id: string;
  direction: ChequeDirection;
  status: ChequeStatus;
  cheque_number: string;
  serial_number: string;
  bank_account_id?: string | null;
  cheque_book_id?: string | null;
  bank_name: string;
  branch_name: string;
  issue_date: string;
  due_date: string;
  cleared_date?: string | null;
  amount: string;
  currency_code: string;
  payer_name: string;
  payer_id_no: string;
  payee_name: string;
  customer_id?: string | null;
  supplier_id?: string | null;
  journal_entry_id?: string | null;
  bounce_journal_entry_id?: string | null;
  deposited_to_account_id?: string | null;
  bounce_reason: string;
  description: string;
  notes: string;
  created_at: string;
};

export type ChequeBook = {
  id: string;
  bank_account_id: string;
  series_number: string;
  start_number: number;
  end_number: number;
  received_date: string;
  notes: string;
  is_active: boolean;
  created_at: string;
};

export type TreasuryAccountType = 'cash_box' | 'bank_account';
export type TreasuryDirection = 'in' | 'out';
export type TreasuryMethod = 'cash' | 'transfer' | 'card' | 'pos' | 'online' | 'cheque' | 'other';

export type TreasuryTransaction = {
  id: string;
  fiscal_year_id: string;
  transaction_number: number;
  transaction_date: string;
  direction: TreasuryDirection;
  method: TreasuryMethod;
  account_type: TreasuryAccountType;
  cash_box_id?: string | null;
  bank_account_id?: string | null;
  amount: string;
  currency_code: string;
  counterparty_account_id?: string | null;
  counterparty_name?: string;
  reference: string;
  description: string;
  cheque_id?: string | null;
  journal_entry_id?: string | null;
  is_reconciled: boolean;
  is_voided: boolean;
  void_reason: string;
  created_at: string;
};

export type InternalTransfer = {
  id: string;
  fiscal_year_id: string;
  transfer_number: number;
  transfer_date: string;
  from_type: TreasuryAccountType;
  from_cash_box_id?: string | null;
  from_bank_id?: string | null;
  to_type: TreasuryAccountType;
  to_cash_box_id?: string | null;
  to_bank_id?: string | null;
  amount: string;
  fee: string;
  fee_account_id?: string | null;
  method: TreasuryMethod;
  reference: string;
  description: string;
  out_transaction_id?: string | null;
  in_transaction_id?: string | null;
  journal_entry_id?: string | null;
  is_voided: boolean;
  void_reason: string;
  created_at: string;
};

export type BankStatement = {
  id: string;
  bank_account_id: string;
  statement_date: string;
  period_start: string;
  period_end: string;
  opening_balance: string;
  closing_balance: string;
  notes: string;
  lines: BankStatementLine[];
  created_at: string;
};

export type BankStatementLine = {
  id: string;
  line_date: string;
  description: string;
  reference: string;
  debit: string;
  credit: string;
  matched_transaction_id?: string | null;
  is_matched: boolean;
};

export type TreasurySettings = {
  default_cash_box_id?: string | null;
  default_bank_account_id?: string | null;
  default_cheque_receivable_account_id?: string | null;
  default_cheque_payable_account_id?: string | null;
  default_bank_fee_account_id?: string | null;
};

export type MatchSuggestion = {
  line_id: string;
  transactions: TreasuryTransaction[];
};

// ── Moadian (سامانه مؤدیان) ─────────────────────────────────

export type MoadianEnvironment = 'sandbox' | 'production';

export type MoadianConfig = {
  economic_code: string;
  taxpayer_id: string;
  memory_id: string;
  client_id: string;
  has_private_key: boolean;
  has_org_public_key: boolean;
  org_key_id: string;
  environment: MoadianEnvironment;
  base_url: string;
  is_active: boolean;
  cached_token_valid: boolean;
};

// گزارش فصلی (ماده ۱۶۹ مکرر)
export type MoadianSeasonalRow = {
  name: string;
  national_id: string;
  tax_id: string;
  economic_code: string;
  is_legal: boolean;
  invoice_count: number;
  total_amount: string;
  tax_amount: string;
  grand_total: string;
};

export type MoadianSeasonalTotals = {
  invoice_count: number;
  total_amount: string;
  tax_amount: string;
  grand_total: string;
};

export type MoadianSeasonalReport = {
  tenant_id: string;
  year: number;
  quarter: number;
  from_date: string;
  to_date: string;
  sales: MoadianSeasonalRow[] | null;
  purchases: MoadianSeasonalRow[] | null;
  sales_total: MoadianSeasonalTotals;
  purchases_total: MoadianSeasonalTotals;
};

// اظهارنامه ارزش افزوده
export type MoadianVATSide = {
  invoice_count: number;
  taxable_base: string;
  exempt_base: string;
  total_base: string;
  vat_amount: string;
};

export type MoadianVATReturn = {
  tenant_id: string;
  year: number;
  quarter: number;
  from_date: string;
  to_date: string;
  sales: MoadianVATSide;
  purchases: MoadianVATSide;
  output_vat: string;
  input_vat: string;
  payable: string;
  is_refund: boolean;
};

export type MoadianSubmissionStatus =
  | 'pending' | 'submitted' | 'accepted' | 'rejected' | 'error' | 'cancelled';

export type MoadianSubmission = {
  id: string;
  sales_document_id: string;
  ino: string;
  irtaxid?: string;
  reference_number?: string;
  status: MoadianSubmissionStatus;
  invoice_type: number;
  invoice_subtype: number;
  error_code?: string;
  error_message?: string;
  submitted_at?: string;
  confirmed_at?: string;
  created_at: string;
};

// ── Subscription ────────────────────────────────────────────

export type PlanLimits = {
  max_users?: number;          // -1 = unlimited
  max_invoices_per_month?: number;
  treasury?: boolean;
  moadiyan?: boolean;
  advanced_reports?: boolean;
  priority_support?: boolean;
  [k: string]: unknown;
};

export type Plan = {
  id: string;
  code: string;
  name: string;
  description: string;
  duration_days: number;
  price_irr: number;
  is_active: boolean;
  limits: PlanLimits;
  display_order: number;
};

export type SubscriptionStatus = 'trial' | 'active' | 'expired' | 'cancelled';

export type Subscription = {
  id: string;
  tenant_id: string;
  plan_id?: string;
  status: SubscriptionStatus;
  trial_starts_at: string;
  trial_ends_at: string;
  current_period_start?: string;
  current_period_end?: string;
  has_used_trial: boolean;
  cancelled_at?: string;
  cancel_reason?: string;
  is_active: boolean;
  days_remaining: number;
  effective_ends_at: string;
  plan?: Plan;
};

export type PaymentStatus =
  | 'pending' | 'redirected' | 'paid' | 'failed' | 'verified' | 'refunded';

export type SubscriptionPayment = {
  id: string;
  tenant_id: string;
  plan_id: string;
  amount_irr: number;
  status: PaymentStatus;
  gateway: string;
  gateway_authority?: string;
  gateway_ref_id?: string;
  gateway_card_pan?: string;
  activated_subscription_id?: string;
  initiated_at: string;
  paid_at?: string;
  verified_at?: string;
  failed_at?: string;
  failure_reason?: string;
};

export type InitiatePaymentResult = {
  payment_id: string;
  redirect_url: string;
  authority: string;
};

export type VerifyPaymentResult = {
  payment: SubscriptionPayment;
  subscription?: Subscription;
};

export type ZarinpalConfig = {
  merchant_id: string;
  is_sandbox: boolean;
  callback_url: string;
  updated_at: string;
};
// ── Backup ─────────────────────────────────────────────────────

export type BackupStatus = 'pending' | 'running' | 'completed' | 'failed';
export type BackupFormat = 'json' | 'sql';
export type BackupFrequency = 'daily' | 'weekly' | 'monthly';

export type TenantBackup = {
  id: string;
  tenant_id: string;
  format: BackupFormat;
  status: BackupStatus;
  file_size_bytes: number;
  sha256?: string;
  is_scheduled: boolean;
  table_counts?: Record<string, number>;
  error_message?: string;
  email_sent_to?: string;
  email_sent_at?: string;
  started_at?: string;
  completed_at?: string;
  expires_at?: string;
  created_at: string;
};

export type BackupSchedule = {
  tenant_id: string;
  is_active: boolean;
  frequency: BackupFrequency;
  format: BackupFormat;
  retention_count: number;
  email_to: string;
  run_hour: number;
  last_run_at?: string;
  next_run_at?: string;
};

export type RestoreResult = {
  new_tenant_id: string;
  new_tenant_name: string;
  table_counts: Record<string, number>;
  duration_sec: number;
};

// ── Phase 3: Sales Agents ──────────────────────────────────

export type AgentType = 'sales_rep' | 'visitor' | 'marketer';
export type AgentStatus = 'active' | 'inactive';
export type CommissionType = 'percentage' | 'fixed' | 'mixed' | '';
export type CommissionBase = 'gross' | 'net' | 'collected';
export type RuleScope = 'all' | 'category' | 'product' | 'customer';
export type CommissionStatus = 'pending' | 'approved' | 'paid' | 'cancelled';
export type AttributionStatus = 'active' | 'expired' | 'revoked';
export type VisitOutcome = 'order_placed' | 'no_order' | 'not_present' | 'rescheduled' | 'cancelled';

export type SalesAgent = {
  id: string;
  user_id: string | null;
  code: string;
  full_name: string;
  national_code: string;
  phone: string;
  email: string;
  address: string;
  agent_type: AgentType;
  territory: string;
  can_issue_invoices: boolean;
  visit_allowance_per_day: string | null;
  default_commission_type: CommissionType;
  default_commission_rate: string | null;
  default_fixed_per_invoice: string | null;
  default_commission_base: CommissionBase;
  marketer_validity_months: number | null;
  status: AgentStatus;
  hire_date: string | null;
  notes: string;
  created_at: string;
};

export type CommissionRule = {
  id: string;
  agent_id: string;
  scope: RuleScope;
  scope_id: string | null;
  commission_type: CommissionType;
  rate: string | null;
  fixed_amount: string | null;
  base: CommissionBase;
  priority: number;
  is_active: boolean;
  notes: string;
  created_at: string;
};

export type Commission = {
  id: string;
  agent_id: string;
  sales_document_id: string;
  agent_type_snapshot: string;
  agent_code_snapshot: string;
  agent_name_snapshot: string;
  base_amount: string;
  share_percent: string;
  commission_type: CommissionType;
  rate: string | null;
  fixed_amount: string | null;
  base: CommissionBase; // Phase 3.2
  calculated_amount: string;
  status: CommissionStatus;
  approved_at: string | null;
  approved_by: string | null;
  paid_at: string | null;
  paid_by: string | null;
  payment_journal_id: string | null;
  notes: string;
  created_at: string;
};

export type MarketerAttribution = {
  id: string;
  marketer_agent_id: string;
  marketer_name: string;
  customer_id: string;
  customer_name: string;
  attributed_at: string;
  valid_until: string;
  status: AttributionStatus;
  notes: string;
  created_at: string;
};

export type VisitLog = {
  id: string;
  agent_id: string;
  agent_name: string;
  customer_id: string;
  customer_name: string;
  visit_date: string;
  visit_time: string | null;
  duration_minutes: number | null;
  outcome: VisitOutcome;
  related_sales_doc_id: string | null;
  notes: string;
  location_address: string;
  // Phase 4.3: GPS
  latitude: string | null;
  longitude: string | null;
  accuracy_meters: number | null;
  location_recorded_at: string | null;
  created_at: string;
};

export type AgentStats = {
  total_visits: number;
  with_order_visits: number;
  conversion_percent: number;
};

// ════════════════════════════════════════════════════════════════
// Phase 4: Visitor Portal
// ════════════════════════════════════════════════════════════════

export type AgentCredential = {
  id: string;
  agent_id: string;
  agent_name: string;
  agent_code: string;
  agent_type: string;
  username: string;
  is_active: boolean;
  is_locked: boolean;
  last_login_at: string | null;
  last_login_ip: string;
  failed_attempts: number;
  locked_until: string | null;
  created_at: string;
  password_changed_at: string;
};

export type AgentSession = {
  id: string;
  device_info: string;
  ip_address: string;
  expires_at: string;
  revoked_at: string | null;
  revoked_reason: string;
  created_at: string;
  last_used_at: string;
  is_active: boolean;
};

export type CreateCredentialInput = {
  username: string;
  password: string;
  is_active: boolean;
};

export type UpdateCredentialInput = {
  username: string;
  password?: string;
  is_active: boolean;
};

export type VisitorLoginResponse = {
  token: string;
  expires_at: string;
  agent: {
    id: string;
    name: string;
    code: string;
    agent_type: string;
    tenant_id: string;
  };
};

// ════════════════════════════════════════════════════════════════════
// Phase D — Online Storefront
// ════════════════════════════════════════════════════════════════════

export type StorefrontSettings = {
  tenant_id: string;
  is_enabled: boolean;
  display_name: string;
  tagline: string;
  description: string;
  logo_url: string;
  cover_url: string;
  theme_color: string;
  contact_phone: string;
  contact_email: string;
  address: string;
  instagram_handle: string;
  telegram_handle: string;
  currency_label: string;
  min_order_amount: string;
  allow_guest_checkout: boolean;
  delivery_note: string;
  cash_on_delivery: boolean;
  online_payment: boolean;
  meta_title: string;
  meta_description: string;
};

export type UpdateStorefrontSettingsInput = {
  is_enabled: boolean;
  display_name: string;
  tagline?: string;
  description?: string;
  logo_url?: string;
  cover_url?: string;
  theme_color: string;
  contact_phone?: string;
  contact_email?: string;
  address?: string;
  instagram_handle?: string;
  telegram_handle?: string;
  currency_label: string;
  min_order_amount?: string;
  allow_guest_checkout: boolean;
  delivery_note?: string;
  cash_on_delivery: boolean;
  online_payment: boolean;
  meta_title?: string;
  meta_description?: string;
};

export type CustomerOrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded';

export type CustomerOrderPaymentMethod =
  | 'cod'
  | 'online_gateway'
  | 'card_to_card'
  | 'manual';

export type CustomerOrderLine = {
  line_no: number;
  product_id: string;
  product_name: string;
  product_code?: string;
  unit_label?: string;
  quantity: string;
  unit_price: string;
  discount_amount: string;
  tax_rate: string;
  line_total: string;
};

export type CustomerOrderListItem = {
  id: string;
  order_number: string;
  status: CustomerOrderStatus;
  customer_name: string;
  customer_phone: string;
  total_amount: string;
  payment_method?: CustomerOrderPaymentMethod;
  placed_at: string;
};

export type CustomerOrderDetail = CustomerOrderListItem & {
  customer_email?: string;
  shipping_address: string;
  shipping_city?: string;
  shipping_province?: string;
  shipping_postal_code?: string;
  customer_note?: string;
  subtotal: string;
  discount_amount: string;
  tax_amount: string;
  shipping_amount: string;
  shipping_method_id?: string | null;
  shipping_method_name?: string;
  tracking_code?: string;
  tracking_carrier?: string;
  payment_reference?: string;
  paid_at?: string;
  confirmed_at?: string;
  shipped_at?: string;
  delivered_at?: string;
  cancelled_at?: string;
  cancelled_reason?: string;
  lines: CustomerOrderLine[];
};

export type CustomerOrderListFilter = {
  status?: CustomerOrderStatus;
  phone?: string;
  limit?: number;
  offset?: number;
};

// ════════════════════════════════════════════════════════════════════
// Phase E — Payment Gateways
// ════════════════════════════════════════════════════════════════════

export type PaymentProvider = 'zarinpal' | 'idpay' | 'nextpay' | 'payping';

export type PaymentGatewayResponse = {
  id: string;
  provider: string;
  is_enabled: boolean;
  is_sandbox: boolean;
  is_default: boolean;
  merchant_id_masked: string;
  has_api_key: boolean;
  callback_url?: string;
  additional_config?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type UpsertPaymentGatewayRequest = {
  provider: string;
  is_enabled: boolean;
  is_sandbox: boolean;
  is_default: boolean;
  merchant_id: string;
  api_key?: string;
  callback_url?: string;
  additional_config?: Record<string, unknown>;
};

// ── افزوده‌های محلی ─────────────────────────────────────────

export type AgingReport = {
  as_of_date: string;
  direction: 'receivable' | 'payable';
  account_id: string;
  account_code: string;
  account_name: string;
  dimension_type: string;
  bucket_labels: string[];
  rows: AgingRow[];
  total: string;
  bucket_totals: string[];
};

// ── سن مطالبات / بدهی‌ها ─────────────────────────────────────────
export type AgingRow = {
  floating_sub_id: string;
  floating_sub_code: string;
  floating_sub_name: string;
  balance: string;
  buckets: string[];
  oldest_days: number;
};

export type FloatingTBReport = {
  tafsili_type: number | null;
  tafsili_type_name: string;
  account_id: string | null;
  account_code: string;
  account_name: string;
  rows: FloatingTBRow[];
  total_period_debit: string;
  total_period_credit: string;
  total_opening_balance_debit: string;
  total_opening_balance_credit: string;
  total_closing_balance_debit: string;
  total_closing_balance_credit: string;
};

// ── تراز تفصیلی شناور ───────────────────────────────────────────
export type FloatingTBRow = {
  floating_sub_id: string;
  floating_sub_code: string;
  floating_sub_name: string;
  period_debit: string;
  period_credit: string;
  opening_balance_debit: string;
  opening_balance_credit: string;
  closing_balance_debit: string;
  closing_balance_credit: string;
};

export type OptionKind = 'select' | 'number' | 'addon';

export type OptionRole = '' | 'width' | 'height' | 'length' | 'quantity';

export type OptionSelection = { key: string; value?: string; num?: string };

export type PriceQuote = {
  mode: PricingMode;
  base_units: string;
  base_price: string;
  base_amount: string;
  adjustments: Array<{ label: string; amount: string }>;
  unit_price: string;
  summary: string;
};

export type OrderStage = {
  id: string; name: string; color: StageColor; sort_order: number;
  is_final: boolean; notify_sms: boolean; sms_text: string; is_active: boolean; count?: number;
};


export type PriceDeltaMode = 'fixed' | 'per_base';

// ── محصول پارامتری ───────────────────────────────────────────────
export type PricingMode = 'fixed' | 'per_unit' | 'per_area' | 'per_length';

export type ProductOption = {
  id: string;
  key: string;
  label: string;
  kind: OptionKind;
  role: OptionRole;
  is_required: boolean;
  sort_order: number;
  min_value: string | null;
  max_value: string | null;
  step_value: string | null;
  default_value: string | null;
  unit_label: string;
  addon_price: string;
  addon_price_mode: PriceDeltaMode;
  values: ProductOptionValue[];
};

export type ProductOptionValue = {
  id: string;
  value: string;
  price_delta: string;
  delta_mode: PriceDeltaMode;
  sort_order: number;
  is_active: boolean;
};


// ── مراحل کار قابل‌تعریف ─────────────────────────────────────────
export type StageColor = 'gray' | 'blue' | 'amber' | 'green' | 'red' | 'purple';


export type OrderStageInput = { name: string; color: StageColor; is_final: boolean; notify_sms: boolean; sms_text: string };

export type StageChangeResult = { stage?: OrderStage; sms_sent: boolean; sms_error: string };

export type StageHistoryEntry = { id: string; stage_id: string | null; stage_name: string; note: string; sms_sent: boolean; changed_at: string };

// ── پیشنهاد سفارش خرید ───────────────────────────────────────────
export type ReorderSuggestion = {
  variant_id: string;
  product_code: string;
  product_name: string;
  base_unit: string;
  on_hand: string;
  sold_qty: string;
  daily_rate: string;
  days_left: string;
  suggested_qty: string;
  supplier_id: string | null;
  supplier_name: string;
  last_price?: string;
  estimated_amount?: string;
  urgency: 'critical' | 'warning' | 'normal';
};

// ── انحراف تولید ─────────────────────────────────────────────────
export type MaterialVarianceRow = {
  product_id: string;
  product_code: string;
  product_name: string;
  unit: string;
  standard_qty: string;
  actual_qty: string;
  qty_variance: string;
  standard_cost: string;
  actual_cost: string;
  cost_variance: string;
};

export type ProductionVariance = {
  order_id: string;
  order_no: string;
  product_name: string;
  status: string;
  planned_quantity: string;
  produced_quantity: string;
  wasted_quantity: string;
  quantity_variance: string;
  materials: MaterialVarianceRow[] | null;
  standard_material_cost: string;
  actual_material_cost: string;
  material_cost_variance: string;
  overhead_cost: string;
  labor_cost: string;
  total_actual_cost: string;
};
