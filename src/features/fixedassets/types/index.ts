export type DepreciationMethod = 'straight_line' | 'declining' | 'units_of_production';

export type AssetStatus = 'active' | 'under_repair' | 'idle' | 'disposed' | 'written_off';

export type AssetCategory = {
  id: string;
  code: string;
  name: string;
  cost_account_code: string;
  accumulated_dep_account_code: string;
  dep_expense_account_code: string;
  default_useful_life_years: number;
  default_dep_method: DepreciationMethod;
  default_salvage_percent: string;
  is_active: boolean;
  notes: string;
  asset_count: number;
  created_at: string;
};

export type CreateCategoryInput = {
  code: string;
  name: string;
  cost_account_code?: string;
  accumulated_dep_account_code?: string;
  dep_expense_account_code?: string;
  default_useful_life_years: number;
  default_dep_method?: DepreciationMethod;
  default_salvage_percent?: string;
  is_active: boolean;
  notes?: string;
};

export type UpdateCategoryInput = Omit<CreateCategoryInput, 'code'>;

export type Asset = {
  id: string;
  category_id: string;
  category_name: string;
  category_code: string;
  asset_no: string;
  name: string;
  description: string;
  serial_no: string;
  purchase_date: string;
  in_service_date: string;
  acquisition_cost: string;
  salvage_value: string;
  depreciation_method: DepreciationMethod;
  useful_life_months: number;
  declining_rate: string;
  total_units: string;
  units_produced_to_date: string;
  status: AssetStatus;
  location: string;
  custodian_employee_id: string | null;
  custodian_employee_name: string;
  accumulated_depreciation: string;
  book_value: string;
  last_depreciated_date: string | null;
  disposal_date: string | null;
  disposal_amount: string;
  created_at: string;
};

export type CreateAssetInput = {
  category_id: string;
  asset_no?: string;
  name: string;
  description?: string;
  serial_no?: string;
  purchase_date: string;
  in_service_date?: string;
  acquisition_cost: string;
  salvage_value?: string;
  depreciation_method?: DepreciationMethod;
  useful_life_months?: number;
  declining_rate?: string;
  total_units?: string;
  location?: string;
  custodian_employee_id?: string;
};

export type UpdateAssetInput = {
  name: string;
  description?: string;
  serial_no?: string;
  location?: string;
  custodian_employee_id?: string;
};

export type ListResult<T> = { data: T[]; total: number };

// ── Depreciation ─────────────────────────────────────────────────

export type DepreciationPeriodStatus = 'open' | 'calculated' | 'finalized';

export type DepreciationPeriod = {
  id: string;
  year_jalali: number;
  month_jalali: number;
  period_no: string;
  end_date: string;
  status: DepreciationPeriodStatus;
  journal_entry_id: string | null;
  finalized_at: string | null;
  notes: string;
  line_count: number;
  total_depreciation: string;
  created_at: string;
};

export type CreateDepPeriodInput = {
  year_jalali: number;
  month_jalali: number;
  end_date: string;
  notes?: string;
};

export type DepreciationLine = {
  id: string;
  period_id: string;
  asset_id: string;
  asset_no: string;
  asset_name: string;
  category_name: string;
  opening_book_value: string;
  depreciation_amount: string;
  closing_book_value: string;
  method_used: DepreciationMethod;
  created_at: string;
};

export type BatchCalcResult = {
  period_id: string;
  calculated: number;
  skipped: number;
  total_dep: string;
  errors: string[];
};

export type MonthlyForecast = {
  month_offset: number;
  dep_amount: string;
  accumulated_dep: string;
  book_value: string;
};

export type AssetSchedule = {
  asset_id: string;
  asset_no: string;
  forecast: MonthlyForecast[];
};

// ── Disposal ─────────────────────────────────────────────────────

export type DisposalType = 'sale' | 'scrap' | 'write_off' | 'transfer';

export type Disposal = {
  id: string;
  asset_id: string;
  asset_no: string;
  asset_name: string;
  category_name: string;
  disposal_no: string;
  disposal_type: DisposalType;
  disposal_date: string;
  acquisition_cost_snapshot: string;
  accumulated_dep_snapshot: string;
  book_value_snapshot: string;
  sale_amount: string;
  gain_loss: string;
  buyer_name: string;
  reason: string;
  journal_entry_id: string | null;
  created_at: string;
};

export type CreateDisposalInput = {
  asset_id: string;
  disposal_type: DisposalType;
  disposal_date: string;
  sale_amount?: string;
  buyer_name?: string;
  reason?: string;
};

// ── Maintenance ──────────────────────────────────────────────────

export type MaintenanceType = 'routine' | 'repair' | 'overhaul' | 'inspection';

export type Maintenance = {
  id: string;
  asset_id: string;
  asset_no: string;
  asset_name: string;
  maintenance_no: string;
  maintenance_type: MaintenanceType;
  maintenance_date: string;
  description: string;
  cost: string;
  vendor: string;
  capitalize: boolean;
  performed_by: string | null;
  performed_by_name: string;
  journal_entry_id: string | null;
  notes: string;
  created_at: string;
};

export type CreateMaintenanceInput = {
  asset_id: string;
  maintenance_type?: MaintenanceType;
  maintenance_date: string;
  description: string;
  cost?: string;
  vendor?: string;
  capitalize?: boolean;
  performed_by?: string;
  notes?: string;
};

// ── Reports ──────────────────────────────────────────────────────

export type AssetRegisterRow = {
  asset_id: string;
  asset_no: string;
  name: string;
  category_name: string;
  purchase_date: string;
  in_service_date: string;
  acquisition_cost: string;
  accumulated_depreciation: string;
  book_value: string;
  status: AssetStatus;
  location: string;
  depreciation_method: DepreciationMethod;
};

export type AssetAgingBucket = {
  bucket_label: string;
  asset_count: number;
  total_cost: string;
  total_acc_dep: string;
  total_book_value: string;
};

export type DisposalSummaryRow = {
  disposal_id: string;
  disposal_no: string;
  disposal_date: string;
  disposal_type: string;
  asset_no: string;
  asset_name: string;
  category_name: string;
  book_value_snapshot: string;
  sale_amount: string;
  gain_loss: string;
  buyer_name: string;
};

export type DisposalSummaryResult = {
  rows: DisposalSummaryRow[];
  total_book_value: string;
  total_sale: string;
  total_gain: string;
  total_loss: string;
  net_gain_loss: string;
};
