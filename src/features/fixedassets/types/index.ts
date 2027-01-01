// دارایی ثابت — هماهنگ با بک‌اند (internal/fixedassets)

export type Method = 'straight_line' | 'declining_balance' | 'none';
export type AssetStatus = 'draft' | 'cip' | 'active' | 'fully_depreciated' | 'sold' | 'disposed' | 'inactive';
export type AcquisitionType = 'purchase' | 'opening' | 'owner_contribution' | 'free' | 'transfer_in' | 'cip' | 'other';

export type Category = {
  id: string; code: string; name: string; accounting_detail_id: string; accounting_detail_code: string;
  default_useful_life_months: number; default_method: Method; default_declining_rate: string; default_salvage_percent: string;
  is_active: boolean; asset_count: number;
};
export type CategoryInput = {
  code: string; name: string; default_useful_life_months: number; default_method: Method;
  default_declining_rate: string; default_salvage_percent: string; is_active?: boolean;
};

export type Location = { id: string; parent_id: string | null; code: string; name: string; is_active: boolean; asset_count: number };
export type Custodian = { id: string; name: string; title: string; accounting_detail_id: string | null; is_active: boolean; asset_count: number };
export type DetailOption = { id: string; code: string; name: string; type_id: number };

export type Asset = {
  id: string; asset_code: string; asset_tag: string | null; title: string; description: string;
  category_id: string; category_name: string; parent_asset_id: string | null;
  acquisition_type: AcquisitionType; acquisition_date: string | null; in_service_date: string | null; depreciation_start_date: string | null;
  useful_life_months: number; depreciation_method: Method; declining_rate: string; salvage_value: string;
  location_id: string | null; location_name: string; custodian_id: string | null; custodian_name: string;
  cost_center_detail_id: string | null; cost_center_name: string; supplier_detail_id: string | null; supplier_name: string;
  supplier_invoice_no: string; supplier_invoice_date: string | null; serial_no: string; manufacturer: string; model: string; notes: string;
  status: AssetStatus; cost: string; accumulated_depreciation: string; accumulated_impairment: string; revaluation_surplus: string;
  net_book_value: string; depreciated_through: string | null; disposed_at: string | null; has_financial_events: boolean; created_at: string;
};
export type AssetInput = {
  asset_tag?: string; title: string; description?: string; category_id: string; parent_asset_id?: string | null;
  useful_life_months?: number; depreciation_method?: Method | ''; declining_rate?: string; salvage_value?: string;
  location_id?: string | null; custodian_id?: string | null; cost_center_detail_id?: string | null;
  serial_no?: string; manufacturer?: string; model?: string; notes?: string;
};

export type AssetEvent = {
  id: string; event_type: string; event_date: string; cost_delta: string; acc_dep_delta: string; impairment_delta: string;
  surplus_delta: string; vat_amount: string; proceeds: string; gain_loss: string; book_value_after: string;
  counterparty_name: string; reference_no: string; reason: string; description: string;
  journal_entry_id: string | null; journal_number: number | null; journal_status: string;
};
export type AssetTransfer = {
  id: string; transfer_date: string; from_location: string; to_location: string; from_custodian: string; to_custodian: string;
  from_cost_center: string; to_cost_center: string; reason: string;
};
export type AssetHistory = { events: AssetEvent[]; transfers: AssetTransfer[] };
export type Attachment = { id: string; kind: string; file_name: string; url: string; download_url?: string; content_type: string; size_bytes: number; created_at: string };

export type DepreciationLine = {
  asset_id: string; asset_code: string; title: string; category_name: string; cost_center_name: string;
  from: string; to: string; opening_book_value: string; amount: string; accumulated_after: string; closing_book_value: string;
};
export type DepreciationPreview = { from: string; to: string; lines: DepreciationLine[]; total: string; asset_count: number };
export type DepreciationRun = {
  id: string; run_no: string; period_from: string; period_to: string; status: 'posted' | 'cancelled'; total_amount: string; asset_count: number;
  journal_entry_id: string | null; journal_number: number | null; journal_status: string; created_at: string;
};

export type Count = {
  id: string; count_no: string; count_date: string; location_id: string | null; location_name: string; status: 'open' | 'closed';
  notes: string; total: number; checked: number; variances: number; lines?: CountLine[];
};
export type CountLine = {
  id: string; asset_id: string; asset_code: string; asset_tag: string; title: string; expected_location: string;
  result: 'found' | 'missing' | 'moved' | 'damaged' | null; found_location_id: string | null; found_location_name: string; note: string;
};

export type ReportColumn = { key: string; title: string; type: 'text' | 'money' | 'number' | 'date' | 'status' };
export type Report = {
  name: string; title: string; subtitle?: string; columns: ReportColumn[]; rows: Record<string, string | number | null>[];
  totals?: Record<string, string | number | null>; total: number;
};
export type ReportInfo = { name: string; title: string; group: string; filters: string[] };
export type PageMeta = { page: number; per_page: number; total: number; total_pages: number };
