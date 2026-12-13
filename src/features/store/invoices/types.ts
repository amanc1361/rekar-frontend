import type { VariantAttributeValue } from '@/features/printtemplates/types';
import type { SpecificationDefinition, SpecificationValues } from '@/features/inventory/catalog/types';
/** فاکتورهای فروشگاه (خرید، فروش) — انواع مشترک مطابق API backend (هسته‌ی invoicing) */

export type InvoiceKind = 'purchase' | 'sale' | 'proforma';
export type LineType = 'goods' | 'service';
export type Settlement = 'cash' | 'credit' | 'mixed';
export type DiscountMode = 'percent' | 'amount';
export type ChargeKind = 'addition' | 'deduction';
export type CalcType = 'percentage' | 'fixed';

export const SETTLEMENT_LABEL: Record<Settlement, string> = { cash: 'نقدی', credit: 'نسیه', mixed: 'ترکیبی' };

export const KIND: Record<InvoiceKind, { title: string; plural: string; stockDoc: string; party: string }> = {
  purchase: { title: 'فاکتور خرید', plural: 'فاکتورهای خرید', stockDoc: 'رسید انبار', party: 'فروشنده' },
  sale: { title: 'فاکتور فروش', plural: 'فاکتورهای فروش', stockDoc: 'حواله‌ی انبار', party: 'خریدار' },
  proforma: { title: 'پیش‌فاکتور', plural: 'پیش‌فاکتورها', stockDoc: '', party: 'خریدار' },
};

/** وضعیت در صف سامانه‌ی مالیاتی */
export const TAX_STATUS_LABEL: Record<string, string> = {
  voided: 'ابطال‌شده', ready: 'آماده‌ی ارسال', sending: 'در حال ارسال', submitted: 'ارسال‌شده', accepted: 'پذیرفته‌شده',
  rejected: 'رد شده', send_error: 'خطای ارسال', withdrawn: 'خارج از صف', none: '—',
};

export type InvoiceLine = {
  variant_attributes?: VariantAttributeValue[];
  line_no: number; line_type: LineType;
  variant_id: string | null; warehouse_id: string | null; warehouse_name: string; unit_id: string | null; service_id: string | null;
  item_code: string; item_name: string; unit_name: string;
  quantity: string; unit_price: string; discount_percent: string; discount_amount: string;
  gross_amount: string; net_amount: string; allocated_charges: string; vat_rate: string; vat_amount: string; description: string;
  current_vat_rate?: string;
  receipt_specification_definitions?: SpecificationDefinition[];
  receipt_specification_values?: SpecificationValues;
  /** فقط ردیف خدمت فاکتور فروش: کارکن انجام‌دهنده و سهم ثبت‌شده */
  employee_share?: { performed_by_party_id: string; performed_by_code: string; performed_by_name: string; employee_share_type: '' | EmployeeShareType;
    employee_share_percent: string | null; employee_share_amount: string } | null;
  /** فقط فاکتور فروش: گروه واحد ردیف کالا (area = سطحی) و ابعاد ردیف سطحی (مقدار = طول × عرض × تعداد) */
  unit_group?: string; length?: string | null; width?: string | null; piece_count?: string | null;
};

export type EmployeeShareType = 'percentage' | 'fixed_amount';

export type InvoiceCharge = { kind: ChargeKind; description: string; calc_type: CalcType; percent: string; amount: string };

export type StockDoc = { transaction_id: string; number: number; warehouse_name: string; cost?: string };

export type Invoice = {
  id: string; fiscal_year_id: string; invoice_number: number; invoice_date: string; due_date?: string | null;
  party_id: string; party_code: string; party_name: string; settlement_type: Settlement; vat_enabled: boolean; description: string;
  gross_total: string; line_discount_total: string; lines_net_total: string; additions_total: string; deductions_total: string;
  vat_total: string; final_amount: string; line_count: number; goods_line_count: number;
  returned_amount: string; allocated_amount: string; outstanding_amount: string; payment_status: 'unpaid' | 'partial' | 'paid' | 'returned';
  attachment_name: string; attachment_size: number; created_at: string;
  lines?: InvoiceLine[]; charges?: InvoiceCharge[];
  voucher?: { id: string; document_number: number; status: string } | null;
  // خرید
  supplier_invoice_number?: string; receipts?: StockDoc[];
  // فروش
  default_warehouse_id?: string | null; send_to_taxpayer_system?: boolean; tax_status?: string; cost_total?: string; issues?: StockDoc[];
  source_proforma_id?: string | null; source_proforma_number?: number | null;
  // پیش‌فاکتور (انقضا محاسباتی؛ فاکتور فروش تبدیل‌شده از رابطه)
  valid_until?: string; expired?: boolean; converted_sale_id?: string | null; converted_sale_number?: number | null;
};

export type LineInput = {
  line_type: LineType; variant_id: string | null; warehouse_id: string | null; unit_id: string | null; service_id: string | null;
  quantity: string; unit_price: string; discount_mode: DiscountMode; discount_percent: string; discount_amount: string; description: string;
  receipt_specification_values?: SpecificationValues;
  receipt_specification_definitions?: SpecificationDefinition[];
  /** فقط ردیف خدمت فاکتور فروش */
  performed_by_party_id?: string | null; employee_share_type?: '' | EmployeeShareType; employee_share_percent?: string; employee_share_amount?: string;
  /** فقط ردیف کالای فاکتور فروش با واحد سطحی */
  length?: string | null; width?: string | null; piece_count?: string | null;
};

export type ChargeInput = { kind: ChargeKind; description: string; calc_type: CalcType; percent: string; amount: string };

export type InvoiceInput = {
  import_total?: string;
  tax_mappings?: { line_index: number; item_code: string; unit_code: string }[];
  client_request_id?: string; fiscal_year_id: string; invoice_date: string; due_date?: string; party_id: string;
  settlement_type: Settlement; vat_enabled: boolean; description: string; lines: LineInput[]; charges: ChargeInput[];
  supplier_invoice_number?: string;                                  // خرید
  default_warehouse_id?: string | null; send_to_taxpayer_system?: boolean; // فروش
  source_proforma_id?: string;                                       // فروش تبدیل‌شده از پیش‌فاکتور
  valid_until?: string;                                              // پیش‌فاکتور
};

export type GoodsItem = {
  variant_id: string; code: string; name: string; tracking_type: string; base_unit_id: string;
  units: { id: string; name: string; factor: string; group?: string }[]; vat_rate: string; default_price: string;
  /** موجودی انبار ردیف و همه‌ی انبارها (واحد اصلی) */
  stock: string; total_stock: string;
  receipt_specification_definitions?: SpecificationDefinition[];
};

export type PartyInfo = { id: string; code: string; name: string; mobile: string; balance: string };

export type InvoiceMeta = { next_number: number; default_vat_rate: string; max_attachment_bytes: number; send_to_taxpayer_default?: boolean };

export type StockLevel = { variant_id: string; warehouse_id: string; quantity: string };
