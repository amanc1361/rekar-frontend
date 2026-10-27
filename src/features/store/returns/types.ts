import type { VariantAttributeValue } from '@/features/printtemplates/types';
/** برگشت از خرید / برگشت از فروش — مطابق API backend (store/returns) */
import type { ChargeInput, DiscountMode, InvoiceCharge, StockDoc } from '@/features/store/invoices/types';

export type ReturnKind = 'purchase' | 'sale';

export const RETURN_KIND: Record<ReturnKind, { title: string; plural: string; segment: string; stockDoc: string; invoice: string }> = {
  purchase: { title: 'برگشت از خرید', plural: 'برگشت‌های از خرید', segment: 'purchase-return', stockDoc: 'حواله‌ی انبار', invoice: 'فاکتور خرید' },
  sale: { title: 'برگشت از فروش', plural: 'برگشت‌های از فروش', segment: 'sale-return', stockDoc: 'رسید انبار', invoice: 'فاکتور فروش' },
};

export type ReturnLine = {
  variant_attributes?: VariantAttributeValue[];
  line_no: number; original_line_id: string; variant_id: string; warehouse_id: string; warehouse_name: string; unit_id: string;
  item_code: string; item_name: string; unit_name: string; quantity: string; original_unit_price: string; unit_price: string;
  discount_percent: string; discount_amount: string; gross_amount: string; net_amount: string; vat_rate: string; vat_amount: string; description: string;
};

export type Return = {
  id: string; fiscal_year_id: string; return_number: number; return_date: string;
  original_invoice_id: string; original_invoice_number: number; original_invoice_date: string;
  party_id: string; party_code: string; party_name: string; vat_enabled: boolean; send_to_taxpayer_system: boolean; tax_status: string;
  description: string; gross_total: string; line_discount_total: string; lines_net_total: string; additions_total: string;
  deductions_total: string; vat_total: string; final_amount: string; cost_total: string; line_count: number;
  attachment_name: string; attachment_size: number; created_at: string;
  lines?: ReturnLine[]; charges?: InvoiceCharge[]; stock_docs?: StockDoc[];
  voucher?: { id: string; document_number: number; status: string } | null;
};

export type ReturnableLine = {
  original_line_id: string; line_no: number; variant_id: string; item_code: string; item_name: string; unit_name: string; warehouse_name: string;
  original_quantity: string; previously_returned: string; remaining_returnable: string; original_unit_price: string;
  original_discount_percent: string; vat_rate: string;
};

export type Returnable = {
  invoice_id: string; invoice_number: number; invoice_date: string; party_name: string; party_code: string; final_amount: string;
  vat_enabled: boolean; send_to_taxpayer_system: boolean; lines: ReturnableLine[]; has_returnable_goods: boolean;
};

export type ReturnLineInput = {
  original_line_id: string; quantity: string; unit_price: string; discount_mode: DiscountMode; discount_percent: string; discount_amount: string; description: string;
};

export type ReturnInput = {
  client_request_id?: string; fiscal_year_id: string; return_date: string; original_invoice_id: string;
  vat_enabled: boolean; send_to_taxpayer_system: boolean; description: string; lines: ReturnLineInput[]; charges: ChargeInput[];
};
