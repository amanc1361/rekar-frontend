/** ورود از اکسل — مطابق API یکپارچه‌ی /imports */

export type ImportModule = 'accounting' | 'inventory' | 'store';

export type ImportField = { key: string; title: string; required: boolean; help?: string; example?: string };

export type ImportKind = { key: string; title: string; description: string; fields: ImportField[]; module: ImportModule };

export type SheetInfo = { name: string; headers: string[]; total_rows: number; preview: string[][] };

export type InspectResult = { sheets: SheetInfo[]; sheet: string; mapping: Record<string, number> };

export type RowError = { row: number; field?: string; message: string };

export type ImportResult = {
  dry_run: boolean; total_rows: number; created: number; updated: number; skipped: number;
  errors: RowError[]; info?: Record<string, unknown>;
};

export type VoucherBatch = {
  batch_id: string; created_at: string; total: number; draft: number; temp: number; final: number;
  min_document_number: number; max_document_number: number;
};
