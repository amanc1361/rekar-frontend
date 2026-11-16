/** رسید و حواله‌ی انبار — مطابق API backend. مقادیر رشته‌ی دهدهی؛ تاریخ YYYY-MM-DD. */
import type { SpecificationDefinition, SpecificationValues } from '@/features/inventory/catalog/types';

export type Direction = 'receipt' | 'issue';
export type TxStatus = 'draft' | 'finalized' | 'cancelled';

export type TransactionType = {
  id: string; code: string; title: string; direction: Direction;
  accounting_document_type_id: string | null; accounting_document_code: string;
  requires_accounting: boolean; requires_counterparty: boolean; requires_project: boolean;
  requires_destination_warehouse: boolean; is_system: boolean; requires_cost_center: boolean;
  is_active: boolean; sort_order: number; in_use: boolean;
};

export type TxLine = {
  id: string; line_no: number; variant_id: string; product_code: string; product_name: string;
  unit_id: string; unit_name: string; conversion_factor: string;
  quantity: string; base_quantity: string;
  /** در پاسخ بدون مجوز مبالغ خالی است */
  unit_cost?: string; total_cost?: string;
  tracking_type: 'none' | 'batch' | 'serial';
  batch_number: string; production_date: string | null; expiration_date: string | null; batch_id: string | null;
  serials: string[]; description: string;
  receipt_specification_values?: SpecificationValues;
  receipt_specification_definitions?: SpecificationDefinition[];
};

export type Transaction = {
  id: string; direction: Direction; transaction_number: number;
  transaction_type_id: string; type_code: string; type_title: string;
  warehouse_id: string; warehouse_name: string; document_date: string; status: TxStatus; description: string;
  /** انتقال: انبار مقصد (روی حواله) و سند جفت (حواله ↔ رسید) */
  destination_warehouse_id: string | null; destination_warehouse_name: string; paired_transaction_id: string | null;
  counterparty_detail_id: string | null; counterparty_name: string;
  project_detail_id: string | null; project_name: string;
  cost_center_id: string | null; cost_center_name: string;
  total_quantity: string; total_cost?: string; voucher_id: string | null;
  /** فقط رسید/حواله‌ای که مستقیماً در ماژول انبار ثبت شده است. */
  is_manual: boolean;
  finalized_at: string | null; cancelled_at: string | null; cancel_reason: string;
  lines?: TxLine[];
};

export type TxLineInput = {
  variant_id: string; unit_id: string | null; quantity: string; unit_cost: string;
  batch_number: string; production_date: string | null; expiration_date: string | null; batch_id: string | null;
  serials: string[]; description: string;
  receipt_specification_values?: SpecificationValues;
  receipt_specification_definitions?: SpecificationDefinition[];
};

export type SaveTransactionRequest = {
  transaction_type_id: string; warehouse_id: string; document_date: string; description: string;
  destination_warehouse_id: string | null;
  counterparty_detail_id: string | null; project_detail_id: string | null;
  /** دوره مالی فعال؛ تاریخ برگه باید در آن باشد */
  fiscal_year_id: string;
  cost_center_id: string | null;
  lines: TxLineInput[];
};

export type AvailableBatch = { id: string; batch_number: string; production_date: string | null; expiration_date: string | null; quantity: string };

export type ValueSource = 'DOCUMENT_TOTAL_COST' | 'DOCUMENT_TOTAL_QUANTITY' | 'COUNTERPARTY_ACCOUNTING_DETAIL' | 'PROJECT_ACCOUNTING_DETAIL' | 'WAREHOUSE_ACCOUNTING_DETAIL' | 'COST_CENTER_ACCOUNTING_DETAIL';

export const VALUE_SOURCE_LABELS: Record<ValueSource, string> = {
  DOCUMENT_TOTAL_COST: 'جمع ارزش سند',
  DOCUMENT_TOTAL_QUANTITY: 'جمع مقدار سند',
  COUNTERPARTY_ACCOUNTING_DETAIL: 'تفصیلی طرف مقابل',
  PROJECT_ACCOUNTING_DETAIL: 'تفصیلی پروژه',
  WAREHOUSE_ACCOUNTING_DETAIL: 'تفصیلی انبار',
  COST_CENTER_ACCOUNTING_DETAIL: 'تفصیلی مرکز هزینه',
};

export const AMOUNT_SOURCES: ValueSource[] = ['DOCUMENT_TOTAL_COST', 'DOCUMENT_TOTAL_QUANTITY'];

export type MappingField = {
  field_id: string; key: string; title: string; field_type: 'amount' | 'detail'; required: boolean; value_source: ValueSource | null;
};

export const DIRECTION_LABEL: Record<Direction, string> = { receipt: 'رسید', issue: 'حواله' };
export const STATUS_LABEL: Record<TxStatus, string> = { draft: 'پیش‌نویس', finalized: 'قطعی', cancelled: 'باطل‌شده' };
