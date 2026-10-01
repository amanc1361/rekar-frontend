/** انبارگردانی — مطابق API backend. مقادیر رشته‌ی دهدهی. counted_quantity: null = شمارش نشده (صفر ≠ null). */

export type CountStatus = 'draft' | 'counting' | 'finalized' | 'cancelled';
export type LineFilter = 'all' | 'uncounted' | 'counted' | 'shortage' | 'surplus' | 'nodiff';

export type CountSummary = {
  total_lines: number; counted_lines: number; uncounted_lines: number;
  shortage_lines: number; surplus_lines: number;
  total_shortage_quantity: string; total_surplus_quantity: string;
};

export type StockCount = {
  id: string; count_number: string; warehouse_id: string; warehouse_name: string;
  title: string; description: string; status: CountStatus;
  snapshot_at: string | null; started_at: string | null; finalized_at: string | null; cancelled_at: string | null;
  shortage_issue_transaction_id: string | null; surplus_receipt_transaction_id: string | null;
  created_at: string; summary?: CountSummary;
};

export type LineUnit = { unit_id: string; name: string; factor: string; is_base: boolean };

export type CountLine = {
  id: string; line_no: number; variant_id: string; product_id: string;
  product_code: string; product_name: string; variant_label: string; base_unit: string;
  tracking_type: 'none' | 'batch' | 'serial';
  system_quantity_snapshot: string | null;
  counted_quantity: string | null;
  count_unit_id: string | null; count_unit_name: string;
  base_counted_quantity: string | null;
  difference: string | null;
  counted_at: string | null; description: string;
  version: number;
  units: LineUnit[];
};

export type BatchCount = {
  id: string; batch_id: string | null; batch_number: string; production_date: string | null; expiration_date: string | null;
  system_quantity_snapshot: string; counted_quantity: string | null;
};
export type SerialCount = { serial_number: string; expected: boolean; counted: boolean };

export const STATUS_LABEL: Record<CountStatus, string> = { draft: 'پیش‌نویس', counting: 'در حال شمارش', finalized: 'نهایی', cancelled: 'لغو شده' };
export const FILTER_LABEL: Record<LineFilter, string> = {
  all: 'همه', uncounted: 'شمارش‌نشده', counted: 'شمارش‌شده', shortage: 'کسری', surplus: 'فزونی', nodiff: 'بدون مغایرت',
};
