// انواع خزانه‌داری (هم‌خوان با API پکیج internal/treasury)

export type AccountKind = 'bank' | 'cash' | 'petty';
export const KIND_LABEL: Record<AccountKind, string> = { bank: 'حساب بانکی', cash: 'صندوق', petty: 'تنخواه' };

export type CashAccount = {
  id: string; kind: AccountKind; code: string; title: string;
  bank_name: string; branch_name: string; branch_code: string; account_number: string; card_number: string; iban: string; owner_name: string;
  custodian_party_id: string | null; custodian_name: string; description: string;
  accounting_detail_id: string; detail_code: string; is_active: boolean; balance: string; opening_balance: string; opening_voucher_id: string | null; created_at: string;
};
export type AccountInput = Partial<Omit<CashAccount, 'id' | 'balance' | 'accounting_detail_id' | 'detail_code' | 'created_at' | 'custodian_name' | 'opening_voucher_id'>> & { kind: AccountKind; title: string };

export type VoucherKind = 'receipt' | 'payment';
export const VOUCHER_LABEL: Record<VoucherKind, string> = { receipt: 'قبض دریافت', payment: 'قبض پرداخت' };

export type Method = 'cash' | 'pos' | 'transfer' | 'bank' | 'petty' | 'cheque_in' | 'cheque_out' | 'cheque_spend';
export const METHOD_LABEL: Record<Method, string> = {
  cash: 'نقدی', pos: 'کارت‌خوان', transfer: 'حواله‌ی بانکی', bank: 'بانکی', petty: 'تنخواه', cheque_in: 'چک', cheque_out: 'صدور چک', cheque_spend: 'خرج چک دریافتی',
};
/** روش‌های هر نوع قبض و نوع حساب نقدی هر روش (null = بی‌حساب) — همان قاعده‌ی backend */
export const METHODS: Record<VoucherKind, Partial<Record<Method, AccountKind | null>>> = {
  // ترتیب نمایش روش‌های قبض دریافت: کارت‌خوان، حواله‌ی بانکی، نقدی، چک
  receipt: { pos: 'bank', transfer: 'bank', cash: 'cash', cheque_in: null },
  payment: { bank: 'bank', cash: 'cash', petty: 'petty', cheque_out: 'bank', cheque_spend: null },
};

export type ChequeInput = {
  cheque_number: string; sayad_id: string; issue_date: string; due_date: string; bank_name: string; branch_name: string;
  account_number: string; drawer_name: string; phone: string; description: string;
};
export type LineInput = {
  method: Method; cash_account_id?: string | null; amount: string; reference?: string; line_date?: string; description?: string;
  cheque?: ChequeInput; cheque_id?: string | null;
};
export type InvoiceAllocationInput = { invoice_id: string; amount: string };
export type VoucherInput = { client_request_id?: string; version?: number; voucher_date: string; party_id: string; description: string; lines: LineInput[]; allocations?: InvoiceAllocationInput[]; register_shift_id?: string };

export type VoucherLine = {
  line_no: number; method: Method; cash_account_id: string | null; account_title: string; cheque_id: string | null; cheque_number: string;
  cheque_due_date: string | null; cheque_status: string; cheque_bank: string; sayad_id: string;
  cheque_issue_date: string | null; cheque_branch_name: string; cheque_account_number: string; cheque_drawer_name: string; cheque_phone: string; cheque_description: string;
  amount: string; reference: string; line_date: string | null; description: string;
};
export type Voucher = {
  id: string; kind: VoucherKind; voucher_number: number; voucher_date: string; party_id: string; party_code: string; party_name: string;
  total_amount: string; description: string; status: 'posted' | 'cancelled'; journal_voucher_id: string | null; journal_number: number | null;
  journal_status: string; methods: string; version: number; created_at: string; cancelled_at: string | null; cancel_reason: string; lines?: VoucherLine[];
  register_shift_id?: string; register_name?: string; shift_cash_amount?: string;
  allocations?: { invoice_id: string; invoice_kind: 'sale' | 'purchase'; invoice_number: number; amount: string }[];
};

export type ChequeDirection = 'received' | 'issued';
export const CHEQUE_STATUS_LABEL: Record<string, string> = {
  on_hand: 'نزد صندوق', deposited: 'واگذارشده به بانک', collected: 'وصول‌شده', bounced: 'برگشتی', spent: 'خرج‌شده', cancelled: 'ابطال‌شده',
  issued: 'صادرشده (تحویل‌شده)', cleared: 'وصول‌شده',
};
export const CHEQUE_EVENT_LABEL: Record<string, string> = {
  received: 'دریافت', issued: 'صدور', spent: 'خرج', spend_reversed: 'بازگشت از خرج', cancelled: 'ابطال', deposit: 'واگذاری به بانک',
  collect: 'وصول', bounce: 'برگشت', clear: 'وصول', reverted: 'برگشت عملیات', reminder: 'پیامک یادآوری سررسید',
};
export type ChequeEvent = {
  event: string; event_date: string; from_status: string; to_status: string; party_name: string; account_title: string;
  treasury_voucher_id: string | null; journal_voucher_id: string | null; reason: string; description: string; user_name: string; created_at: string;
};
export type Cheque = {
  id: string; direction: ChequeDirection; cheque_number: string; sayad_id: string; amount: string; issue_date: string | null; due_date: string;
  bank_name: string; branch_name: string; account_number: string; drawer_name: string; party_id: string; party_name: string; phone: string;
  cash_account_id: string | null; account_title: string; holder_party_id: string | null; holder_name: string; status: string;
  origin_voucher_id: string | null; description: string; version: number; events?: ChequeEvent[];
};
/** عملیات مجاز هر وضعیت (هم‌خوان با ماشین حالت backend) */
export const CHEQUE_OPS: Record<ChequeDirection, Record<string, { label: string; from: string[]; needsBank?: boolean; needsReason?: boolean }>> = {
  received: {
    deposit: { label: 'واگذاری به بانک', from: ['on_hand'], needsBank: true },
    collect: { label: 'وصول', from: ['on_hand', 'deposited'], needsBank: true },
    bounce: { label: 'برگشت', from: ['on_hand', 'deposited'], needsReason: true },
  },
  issued: {
    clear: { label: 'وصول', from: ['issued'] },
    bounce: { label: 'برگشت', from: ['issued'], needsReason: true },
  },
};

export type Transfer = {
  id: string; transfer_number: number; transfer_date: string; source_account_id: string; source_title: string; source_kind: AccountKind;
  dest_account_id: string; dest_title: string; dest_kind: AccountKind; amount: string; fee: string; reference: string; description: string;
  status: 'posted' | 'cancelled'; journal_voucher_id: string | null; user_name: string; created_at: string; cancelled_at: string | null; cancel_reason: string;
};
export type TransferInput = { client_request_id?: string; transfer_date: string; source_account_id: string; dest_account_id: string; amount: string; fee: string; reference: string; description: string };

export type PartyRef = { id: string; code: string; name: string; party_type: string; mobile: string; is_active: boolean; balance: string };

export type LedgerLine = {
  journal_line_id: string; entry_id: string; entry_date: string; document_number: number; direction: 'in' | 'out'; amount: string; description: string;
  operation: string; source_module: string; source_document_type: string; source_document_id: string; reference: string; tracking_reference: string;
};
export type StatementLine = {
  id: string; line_no: number; txn_date: string; direction: 'in' | 'out'; amount: string; description: string; reference: string; bank_txn_id: string;
  balance: string | null; source: string; status: 'unmatched' | 'suggested' | 'matched' | 'discrepancy'; match_note: string; ledger?: LedgerLine | null;
};
export const REC_LINE_LABEL: Record<StatementLine['status'], string> = { unmatched: 'تطبیق‌نشده', suggested: 'پیشنهادی', matched: 'تطبیق‌شده', discrepancy: 'دارای مغایرت' };
export type RecSummary = {
  statement_count: number; statement_in: string; statement_out: string; matched: number; discrepancy: number; suggested: number; unmatched: number;
  internal_count: number; internal_unmatched: number; discrepancy_amount: string; statement_closing: string | null; system_balance: string; difference: string | null;
};
export type Reconciliation = {
  id: string; cash_account_id: string; account_title: string; bank_name: string; period_from: string; period_to: string;
  statement_opening: string | null; statement_closing: string | null; status: 'open' | 'finalized' | 'cancelled'; notes: string; version: number;
  created_by_name: string; created_at: string; finalized_at: string | null; summary: RecSummary | null; lines?: StatementLine[];
  internal_unmatched?: LedgerLine[]; events?: { event: string; note: string; user_name: string; created_at: string }[];
};

export type TabularRow = Record<string, string | number | null>;
export type TurnoverRow = {
  entry_id: string; document_number: number; entry_date: string; status: string; document_type_code: string; document_type_title: string;
  source: string; source_module: string; source_document_type: string; source_document_id: string; reference: string;
  account_code: string; account_name: string; description: string; debit: string; credit: string; balance: string; operation: string;
};
export type Turnover = {
  subject: Record<string, string>; from: string; to: string; opening_balance: string; total_debit: string; total_credit: string;
  period_debit: string; period_credit: string; closing_balance: string; closing_nature: string; total: number; rows: TurnoverRow[];
};
export type Liquidity = {
  as_of: string; total: string; totals: Record<AccountKind, string>;
  rows: { id: string; kind: AccountKind; code: string; title: string; bank_name: string; custodian_name: string; is_active: boolean; balance: string }[];
};
