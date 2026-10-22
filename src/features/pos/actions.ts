'use server';

import { apiAuthed } from '@/lib/auth/session';
import { getErrorMessage } from '@/lib/api';
import type { GoodsItem, LineInput } from '@/features/store/invoices/types';
import type { CashMovementShift, CheckoutResult, Hold, Quote, Register, RegisterInput, Shift, ShiftReport, ShiftSale } from './types';

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };
async function run<T>(fn: () => Promise<T>): Promise<R<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export const listRegistersAction = async (tenantId: string) => run(() => apiAuthed<Register[]>('/pos/registers', { tenantId }));
export const cashMovementShiftsAction = async (tenantId: string) => run(() => apiAuthed<CashMovementShift[]>('/pos/cash-movement-shifts', { tenantId }));
export const saveRegisterAction = async (tenantId: string, id: string | null, body: RegisterInput) =>
  run(() => apiAuthed<Register>(id ? `/pos/registers/${id}` : '/pos/registers', { tenantId, method: id ? 'PUT' : 'POST', body }));
export const registerShiftsAction = async (tenantId: string, registerId: string) =>
  run(() => apiAuthed<Shift[]>(`/pos/registers/${registerId}/shifts`, { tenantId, query: { limit: 60 } }));
export const openShiftAction = async (tenantId: string, registerId: string, openingFloat: string) =>
  run(() => apiAuthed<Shift>(`/pos/registers/${registerId}/shifts`, { tenantId, method: 'POST', body: { opening_float: openingFloat || '0' } }));
export const shiftReportAction = async (tenantId: string, shiftId: string) => run(() => apiAuthed<ShiftReport>(`/pos/shifts/${shiftId}/report`, { tenantId }));
export const shiftSalesAction = async (tenantId: string, shiftId: string) => run(() => apiAuthed<ShiftSale[]>(`/pos/shifts/${shiftId}/sales`, { tenantId }));
export const closeShiftAction = async (tenantId: string, shiftId: string, countedCash: string, note: string) =>
  run(() => apiAuthed<ShiftReport>(`/pos/shifts/${shiftId}/close`, { tenantId, method: 'POST', body: { counted_cash: countedCash || '0', note } }));
export const quoteAction = async (tenantId: string, body: { register_id: string; party_id: string | null; lines: LineInput[]; invoice_discount: string }) =>
  run(() => apiAuthed<Quote>('/pos/quote', { tenantId, method: 'POST', body }));
export const checkoutAction = async (tenantId: string, body: {
  shift_id: string; client_request_id: string; party_id: string | null; lines: LineInput[]; invoice_discount: string;
  cash_received: string; card: string; card_reference: string; expected_total: string; note: string;
  /** دلیل تغییر قیمت یا تخفیف بیش از سقف (سرور در این حالت می‌خواهد) */
  override_reason?: string;
}) => run(() => apiAuthed<CheckoutResult>('/pos/checkout', { tenantId, method: 'POST', body }));
export const listHoldsAction = async (tenantId: string, registerId: string) => run(() => apiAuthed<Hold[]>(`/pos/registers/${registerId}/holds`, { tenantId }));
export const saveHoldAction = async (tenantId: string, registerId: string, label: string, payload: unknown) =>
  run(() => apiAuthed<Hold>(`/pos/registers/${registerId}/holds`, { tenantId, method: 'POST', body: { label, payload } }));
export const deleteHoldAction = async (tenantId: string, id: string) => run(() => apiAuthed<void>(`/pos/holds/${id}`, { tenantId, method: 'DELETE' }));

/** جست‌وجوی کالای صندوق: قیمت از فهرست قیمت صندوق (یا پیش‌فرض)، موجودی انبار صندوق، همه‌ی واحدهای کالا */
export const searchPosItemsAction = async (tenantId: string, registerId: string, q: string) =>
  run(() => apiAuthed<GoodsItem[]>(`/pos/registers/${registerId}/items`, { tenantId, query: { q, limit: 20 } }));
/** بارکد: کالا؛ برای بارکد ترازو مقدار (وزن به کیلوگرم یا بر پایه‌ی مبلغ) هم */
export type ScanResult = { item: GoodsItem; quantity: string | null; scale: boolean };
export const posBarcodeAction = async (tenantId: string, registerId: string, code: string) =>
  run(() => apiAuthed<ScanResult | null>(`/pos/registers/${registerId}/barcode`, { tenantId, query: { code } }));
export type ScaleSettings = { enabled: boolean; prefixes: string; code_length: number; value_kind: 'weight' | 'price'; value_length: number };
export const scaleSettingsAction = async (tenantId: string) => run(() => apiAuthed<ScaleSettings>('/pos/scale-settings', { tenantId }));
export const saveScaleSettingsAction = async (tenantId: string, body: ScaleSettings) =>
  run(() => apiAuthed<ScaleSettings>('/pos/scale-settings', { tenantId, method: 'PUT', body }));

/** برگشت از فروش در صندوق */
export type Returnable = {
  invoice_id: string; invoice_number: number; invoice_date: string; party_name: string; final_amount: string;
  lines: { original_line_id: string; item_name: string; item_code: string; unit_name: string; remaining_returnable: string; original_unit_price: string; original_quantity: string }[];
};
export type ReturnResult = { id: string; return_id: string; return_number: number; payment_id: string | null; total: string; refund_cash: string };
export const returnableAction = async (tenantId: string, number: string) => run(() => apiAuthed<Returnable>('/pos/returnable', { tenantId, query: { number } }));
export const posReturnAction = async (tenantId: string, body: { shift_id: string; client_request_id: string; invoice_id: string; lines: { original_line_id: string; quantity: string }[]; refund_cash: boolean; note: string }) =>
  run(() => apiAuthed<ReturnResult>('/pos/returns', { tenantId, method: 'POST', body }));

/** گزارش فروش صندوق */
export type Bucket = { key: string; label: string; count: number; total: string };
export type SalesReport = {
  from: string; to: string;
  summary: { count: number; total: string; cash: string; card: string; credit: string; returns_count: number; returns_total: string; refunds: string; net: string; avg_ticket: string };
  by_day: Bucket[]; by_hour: Bucket[]; by_cashier: Bucket[]; by_register: Bucket[];
  top_items: { variant_id: string; code: string; name: string; unit: string; quantity: string; amount: string }[];
};
export const salesReportAction = async (tenantId: string, from: string, to: string, registerId?: string) =>
  run(() => apiAuthed<SalesReport>('/pos/reports/sales', { tenantId, query: { from, to, ...(registerId ? { register_id: registerId } : {}) } }));
