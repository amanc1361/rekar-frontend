export type Shift = {
  id: string; register_id: string; user_id: string; opened_at: string; opening_float: string; closed_at: string | null;
  counted_cash: string | null; expected_cash: string | null; note: string; status: 'open' | 'closed';
};
export type Register = {
  id: string; name: string; warehouse_id: string; cash_account_id: string; card_account_id: string | null; walk_in_party_id: string | null;
  vat_enabled: boolean; send_to_tax: boolean; receipt_paper: 'receipt' | 'a5' | 'a4'; is_active: boolean; open_shift: Shift | null;
  /** فهرست قیمت صندوق (خالی = فهرست پیش‌فرض شرکت) */
  price_list_id: string | null;
  /** سقف تخفیف کل فاکتور (درصد) بدون مجوز «تخفیف بیش از سقف» */
  max_discount_percent: string;
};
export type RegisterInput = Omit<Register, 'id' | 'open_shift'>;
export type ShiftReport = {
  shift: Shift; register_name: string; sales_count: number; total: string; cash: string; card: string; credit: string; change: string;
  expected_cash: string; difference: string | null;
  /** برگشت‌های شیفت و استرداد نقدی آن‌ها (از نقد مورد انتظار کم شده) */
  returns_count: number; refunds: string;
  cash_movements_in?: string; cash_movements_out?: string;
};
export type CashMovementShift = { id: string; register_id: string; register_name: string; cash_account_id: string; opened_at: string; movement_date: string };
export type ShiftSale = { id: string; invoice_id: string | null; invoice_number: number | null; total: string; cash: string; card: string; credit: string; status: string; created_at: string };
export type Quote = { gross: string; discount: string; deductions: string; vat: string; final: string };
export type CheckoutResult = { sale_id: string; invoice_id: string; invoice_number: number; receipt_id: string | null; total: string; cash: string; card: string; credit: string; change: string };
export type Hold = { id: string; label: string; payload: unknown; created_at: string };
