/** فاکتور خرید (ماژول فروشگاه) — مطابق API backend */

export type LineType = 'goods' | 'service';
export type Settlement = 'cash' | 'credit' | 'mixed';
export type DiscountMode = 'percent' | 'amount';
export type ChargeKind = 'addition' | 'deduction';
export type CalcType = 'percentage' | 'fixed';

export const SETTLEMENT_LABEL: Record<Settlement, string> = { cash: 'نقدی', credit: 'نسیه', mixed: 'ترکیبی' };

export type InvoiceLine = {
  line_no: number; line_type: LineType;
  variant_id: string | null; warehouse_id: string | null; warehouse_name: string; unit_id: string | null; service_id: string | null;
  item_code: string; item_name: string; unit_name: string;
  quantity: string; unit_price: string; discount_percent: string; discount_amount: string;
  gross_amount: string; net_amount: string; allocated_charges: string; vat_rate: string; vat_amount: string; description: string;
};

export type InvoiceCharge = { kind: ChargeKind; description: string; calc_type: CalcType; percent: string; amount: string };

export type PurchaseInvoice = {
  id: string; fiscal_year_id: string; invoice_number: number; invoice_date: string; supplier_invoice_number: string;
  party_id: string; party_code: string; party_name: string; settlement_type: Settlement; vat_enabled: boolean; description: string;
  gross_total: string; line_discount_total: string; lines_net_total: string; additions_total: string; deductions_total: string;
  vat_total: string; final_amount: string; line_count: number; goods_line_count: number;
  attachment_name: string; attachment_size: number; created_at: string;
  lines?: InvoiceLine[]; charges?: InvoiceCharge[];
  receipts?: { transaction_id: string; number: number; warehouse_name: string }[];
  voucher?: { id: string; document_number: number; status: string } | null;
};

export type LineInput = {
  line_type: LineType; variant_id: string | null; warehouse_id: string | null; unit_id: string | null; service_id: string | null;
  quantity: string; unit_price: string; discount_mode: DiscountMode; discount_percent: string; discount_amount: string; description: string;
};

export type ChargeInput = { kind: ChargeKind; description: string; calc_type: CalcType; percent: string; amount: string };

export type PurchaseInput = {
  client_request_id?: string; fiscal_year_id: string; invoice_date: string; supplier_invoice_number: string; party_id: string;
  settlement_type: Settlement; vat_enabled: boolean; description: string; lines: LineInput[]; charges: ChargeInput[];
};

export type GoodsItem = {
  variant_id: string; code: string; name: string; tracking_type: string; base_unit_id: string;
  units: { id: string; name: string; factor: string }[]; vat_rate: string; last_unit_price: string;
};

export type PartyInfo = { id: string; code: string; name: string; mobile: string; balance: string };

export type PurchaseMeta = { next_number: number; default_vat_rate: string; max_attachment_bytes: number };
