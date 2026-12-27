export type ProductionOrderStatus = 'draft' | 'approved' | 'released' | 'in_progress' | 'on_hold' | 'completed' | 'closed' | 'cancelled';

export type BOMItem = {
  component_variant_id?: string | null;
  id: string;
  component_product_id: string;
  component_code: string;
  component_name: string;
  quantity: string;
  unit: string;
  /** واحد از واحدهای خود کالا (خالی = واحد اصلی) */
  unit_id?: string | null;
  /** ضریب تبدیل به واحد اصلی */
  factor?: string;
  base_unit?: string;
  wastage_percent: string;
  sort_order: number;
  notes: string;
};

export type BillOfMaterials = {
 purpose?: "production" | "rework";
  output_variant_id?: string | null;
  published_at?: string | null;
  revision_of_id?: string | null;
  id: string;
  product_id: string;
  product_code: string;
  product_name: string;
  code: string;
  name: string;
  description: string;
  version: string;
  output_quantity: string;
  minutes_per_unit?: string;
  output_unit: string;
  is_default: boolean;
  is_active: boolean;
  notes: string;
  items: BOMItem[];
  created_at: string;
};

export type CreateBOMItemInput = {
  component_variant_id?: string | null;
  component_product_id: string;
  quantity: string;
  unit: string;
  unit_id?: string | null;
  wastage_percent?: string;
  sort_order?: number;
  notes?: string;
};

export type CreateBOMInput = {
 purpose?: "production" | "rework";
  output_variant_id?: string | null;
  product_id: string;
  code: string;
  name: string;
  description?: string;
  version?: string;
  output_quantity: string;
  minutes_per_unit?: string;
  output_unit: string;
  is_default: boolean;
  is_active: boolean;
  notes?: string;
  items: CreateBOMItemInput[];
};

export type UpdateBOMInput = Omit<CreateBOMInput, 'product_id' | 'code'>;

export type CostAllocMethod = 'by_quantity' | 'by_actual_materials';
export type ScrapCostMethod = 'absorb' | 'separate';
export type ProdCostType = 'overhead' | 'labor';

export type ProductionOrderCost = {
 receipt_id?: string | null;
 source_journal_line_id?: string | null; cost_date?: string;
 calculation_basis?: "amount" | "hours" | "units"; basis_quantity?: string; unit_rate?: string; work_label?: string;
  operation_id?: string | null;
  id: string;
  production_order_id: string;
  cost_type: ProdCostType;
  description: string;
  amount: string;
  source_account_id: string | null;
};

export type ManufacturingSettings = {
  default_overhead_percent: string;
  default_labor_per_unit: string;
  overhead_account_id: string | null;
  labor_account_id: string | null;
  auto_apply_defaults: boolean;
};

export type ExplodedNode = {
  product_id: string;
  product_code: string;
  product_name: string;
  product_type: string;
  quantity: string;
  unit: string;
  wastage_percent: string;
  level: number;
  is_manufactured: boolean;
  bom_id?: string;
  children?: ExplodedNode[];
};

export type FlatRequirement = {
  product_id: string;
  product_code: string;
  product_name: string;
  product_type: string;
  total_quantity: string;
  unit: string;
};

export type ExplodedBOM = {
  bom_id: string;
  product_id: string;
  product_name: string;
  output_quantity: string;
  max_depth: number;
  tree: ExplodedNode[];
  raw_materials: FlatRequirement[];
};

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
  materials: MaterialVarianceRow[];
  standard_material_cost: string;
  actual_material_cost: string;
  material_cost_variance: string;
  overhead_cost: string;
  labor_cost: string;
  total_actual_cost: string;
};

export type ProductionOrder = {
  routing_id?: string | null;
  routing_frozen?: boolean;
  bom_frozen?: boolean;
  snapshot_origin?: string;
  cost_status?: string;
  id: string;
  order_no: string;
  product_id: string;
  product_code: string;
  product_name: string;
  bom_id: string;
  bom_code: string;
  planned_quantity: string;
  estimated_minutes?: string;
  produced_quantity: string;
  wasted_quantity: string;
  source_warehouse_id: string | null;
  destination_warehouse_id: string | null;
  cost_center_id?: string | null;
  source_warehouse_name: string;
  dest_warehouse_name: string;
  status: ProductionOrderStatus;
  planned_start_date: string | null;
  planned_end_date: string | null;
  actual_start_date: string | null;
  actual_end_date: string | null;
  total_material_cost: string;
  overhead_cost: string;
  labor_cost: string;
  total_cost: string;
  cost_alloc_method: CostAllocMethod;
  scrap_method: ScrapCostMethod;
  unit_cost: string;
  notes: string;
  created_at: string;
};

export type ListResult<T> = { data: T[]; total: number };

// ── Material Issue ───────────────────────────────────────────────

export type MaterialIssueStatus = 'draft' | 'posted' | 'cancelled';

export type MaterialIssueItem = {
  id: string;
  product_id: string;
  product_code: string;
  product_name: string;
  quantity: string;
  unit: string;
  unit_cost: string;
  total_cost: string;
  sort_order: number;
  notes: string;
};

export type MaterialIssue = {
  operation_id?: string | null;
  id: string;
  production_order_id: string;
  order_no: string;
  issue_no: string;
  issue_date: string;
  warehouse_id: string | null;
  warehouse_name: string;
  status: MaterialIssueStatus;
  total_cost: string;
  journal_entry_id: string | null;
  /** ثبت‌شده پیش از قواعد مالکیت بها (بهای دستی، بدون سند انبار) */
  is_legacy?: boolean;
  /** سند انبار متناظر (بهای واقعی را انبار تعیین کرده) */
  inventory_transaction_id?: string | null;
  notes: string;
  posted_at: string | null;
  created_at: string;
  items: MaterialIssueItem[];
};

export type CreateIssueItemInput = {
  variant_id?: string | null;
  batch_id?: string | null;
  serials?: string[];
  product_id: string;
  quantity: string;
  unit: string;
  unit_id?: string | null;
  unit_cost?: string;
  sort_order?: number;
  notes?: string;
};

export type CreateIssueInput = {
  operation_id?: string | null;
  production_order_id: string;
  issue_no?: string;
  issue_date?: string;
  warehouse_id?: string;
  notes?: string;
  items: CreateIssueItemInput[];
};

// ── Production Receipt ───────────────────────────────────────────

export type ProductionReceiptStatus = 'draft' | 'posted' | 'cancelled';

export type ProductionReceipt = {
  defective_batch_number?: string;
  defective_serials?: string[];
  defective_production_date?: string | null;
  defective_expiration_date?: string | null;
  defective_quantity?: string;
  defective_warehouse_id?: string | null;
  defective_inventory_transaction_id?: string | null;
  defective_inventory_value?: string;
  actual_minutes?: string | null;
  pricing_mode?: 'order' | 'receipt';
  scrap_valuation_method?: 'absorb' | 'recoverable';
  scrap_variant_id?: string | null;
  scrap_warehouse_id?: string | null;
  scrap_recovery_value?: string;
  scrap_inventory_transaction_id?: string | null;
  defect_recovery_value?: string | null;
  defect_loss?: string;
 order_output_id?: string | null; cost_allocation_snapshot?: unknown;
 output_kind?: "healthy" | "defective"; defect_type?: "" | "reworkable" | "irreparable"; defect_reason?: string;
  variant_id?: string | null;
  batch_number?: string;
  serials?: string[];
  production_date?: string | null;
  expiration_date?: string | null;
  overproduction_reason?: string;
  id: string;
  production_order_id: string;
  order_no: string;
  product_code: string;
  product_name: string;
  receipt_no: string;
  receipt_date: string;
  warehouse_id: string | null;
  warehouse_name: string;
  quantity: string;
  wasted_quantity: string;
  unit_cost: string;
  total_cost: string;
  status: ProductionReceiptStatus;
  journal_entry_id: string | null;
  /** ثبت‌شده پیش از قواعد مالکیت بها (بهای دستی، بدون سند انبار) */
  is_legacy?: boolean;
  /** سند انبار متناظر (بهای واقعی را انبار تعیین کرده) */
  inventory_transaction_id?: string | null;
  notes: string;
  posted_at: string | null;
  created_at: string;
};

export type CreateReceiptInput = {
  defective_batch_number?: string;
  defective_serials?: string[];
  defective_production_date?: string | null;
  defective_expiration_date?: string | null;
  defective_quantity?: string;
  defective_warehouse_id?: string;
  actual_minutes?: string;
  scrap_valuation_method?: 'absorb' | 'recoverable';
  scrap_variant_id?: string | null;
  scrap_warehouse_id?: string | null;
  scrap_recovery_value?: string;
  defect_recovery_value?: string;
 order_output_id?: string;
 output_kind?: "healthy" | "defective"; defect_type?: "" | "reworkable" | "irreparable"; defect_reason?: string;
  variant_id?: string | null;
  batch_number?: string;
  serials?: string[];
  production_date?: string | null;
  expiration_date?: string | null;
  overproduction_reason?: string;
  production_order_id: string;
  receipt_no?: string;
  receipt_date?: string;
  warehouse_id?: string;
  quantity: string;
  wasted_quantity?: string;
  notes?: string;
};

// ── Reports ───────────────────────────────────────────────────────

export type ProductionCostRow = {
  product_id: string;
  product_code: string;
  product_name: string;
  order_count: number;
  total_produced: string;
  total_wasted: string;
  total_cost: string;
  avg_unit_cost: string;
};

export type WastageRow = {
  product_id: string;
  product_code: string;
  product_name: string;
  total_planned: string;
  total_produced: string;
  total_wasted: string;
  wastage_pct: string;
};

export type MaterialConsumptionRow = {
  product_id: string;
  product_code: string;
  product_name: string;
  total_qty: string;
  unit: string;
  total_cost: string;
  issue_count: number;
};

export type InProgressRow = {
  order_id: string;
  order_no: string;
  product_code: string;
  product_name: string;
  planned_qty: string;
  produced_qty: string;
  wasted_qty: string;
  progress_pct: string;
  planned_start: string | null;
  planned_end: string | null;
  days_in_progress: number;
};

// ─── تحلیل کفایت مواد ──────────────────────────────────────────────
export type MaterialAvailabilityRow = {
  product_id: string;
  product_code: string;
  product_name: string;
  unit: string;
  required: string;
  available: string;
  shortage: string;
  sufficient: boolean;
};

export type MaterialAvailability = {
  bom_id: string;
  product_id: string;
  product_name: string;
  target_quantity: string;
  can_produce: string;
  all_sufficient: boolean;
  rows: MaterialAvailabilityRow[];
  warehouse_id?: string | null;
};

// ─── پیشخوان تولید ─────────────────────────────────────────────────
export type DashboardOrderRow = {
  id: string;
  order_no: string;
  product_name: string;
  planned_quantity: string;
  produced_quantity: string;
  status: string;
  planned_end_date?: string | null;
};

export type ProductionDashboard = {
  approved_orders: number;
  released_orders: number;
  on_hold_orders: number;
  closed_orders: number;
  draft_orders: number;
  in_progress_orders: number;
  completed_orders: number;
  cancelled_orders: number;
  total_orders: number;
  completed_this_month: number;
  produced_this_month: string;
  wasted_this_month: string;
  cost_this_month: string;
  total_boms: number;
  total_produced: string;
  total_cost: string;
  active_orders: DashboardOrderRow[];
};

// ── برگشت مواد از تولید و ردیابی بها (مالکیت بها: انبار ← تولید ← حسابداری) ──
export type MaterialReturnItem = {
  id: string; issue_item_id: string; issue_no: string; product_code: string; product_name: string;
  quantity: string; unit_cost: string; total_cost: string; notes: string;
};
export type MaterialReturn = {
  id: string; return_no: string; return_date: string; warehouse_id: string; warehouse_name: string;
  status: 'draft' | 'posted' | 'cancelled'; total_cost: string; inventory_number: number | null; notes: string;
  items: MaterialReturnItem[];
};
export type ReturnableItem = {
  serials?: string[];
  issue_item_id: string; issue_no: string; warehouse_id: string; product_code: string; product_name: string;
  issued: string; returned: string; remaining: string; unit_cost: string;
};
export type CreateReturnInput = {
  production_order_id: string; return_date?: string; warehouse_id: string; notes?: string;
  items: { issue_item_id: string; quantity: string; serials?: string[]; notes?: string }[];
};
export type CostTraceLine = {
  kind: 'issue' | 'return'; document_no: string; date: string; product_code: string; product_name: string;
  quantity: string; unit_cost: string; total_cost: string; inventory_transaction_id: string | null; inventory_number: number | null; legacy: boolean;
};
export type CostTrace = {
  cost_status: 'open' | 'final'; material_cost: string; labor_cost: string; overhead_cost: string; total_cost: string;
  allocated_cost: string; in_process_cost: string; lines: CostTraceLine[];
};

// باقی‌مانده‌ی نیاز مواد یک سفارش (پرکردن فرم حواله)
export type RemainingMaterial = {
  variant_id: string;
  product_id: string; product_code: string; product_name: string; unit_id: string | null; unit: string;
  required: string; issued: string; remaining: string;
};
export type LegacyConvertResult = { issues: number; receipts: number; skipped: string[] };
