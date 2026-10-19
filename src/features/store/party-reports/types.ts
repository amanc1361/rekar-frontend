import type { PartyType } from '../parties/types';

export type Nature = 'debtors' | 'creditors' | 'zero';
export type BalanceRow = { party_id: string; code: string; name: string; party_type: PartyType; is_active: boolean; debit: string; credit: string; balance: string };
export type BalanceTotals = { count: number; debit: string; credit: string; balance: string };
export type LedgerRow = {
  entry_id: string; document_number: number; entry_date: string; status: string; document_type_code: string; document_type_title: string; source: string;
  source_module: string; source_document_type: string; source_document_id: string; reference: string; account_code: string; account_name: string;
  description: string; debit: string; credit: string; balance: string;
};
export type Ledger = {
  party: { id: string; code: string; name: string; party_type: PartyType; mobile: string; address: string }; party_type_label: string;
  from: string; to: string; opening_balance: string; total_debit: string; total_credit: string; period_debit: string; period_credit: string;
  closing_balance: string; closing_nature: string; total: number; rows: LedgerRow[];
};
export type CustomerRow = {
  rank: number; party_id: string; code: string; name: string; invoice_count: number; purchase_days: number; sales: string; return_count: number;
  returns: string; net_sales: string; avg_invoice: string | null; gross_profit: string; margin: string | null; last_purchase: string | null;
};
export type CustomerTotals = { count: number; invoice_count: number; sales: string; returns: string; net_sales: string; gross_profit: string };
export type LastRow = {
  party_id: string; code: string; name: string; party_type: PartyType; last_date: string | null; last_kind: string; source_module: string;
  source_document_type: string; source_document_id: string; document_number: string; entry_id: string | null; amount: string | null;
};

/** نوع / منبع ردیف دفتر — همان قاعده‌ی سرور: عنوان سند خودکار، ابطال، افتتاحیه/اختتامیه، سند خودکار بی‌نوع، دستی */
const MODULE: Record<string, string> = { STORE: 'فروشگاه', TREASURY: 'خزانه‌داری', INVENTORY: 'انبار', SALES: 'فروش', PAYROLL: 'حقوق', FA: 'دارایی ثابت', PRD: 'تولید' };
export function operationLabel(r: Pick<LedgerRow, 'source' | 'document_type_title' | 'source_module'>): string {
  if (r.source === 'reversal' && r.document_type_title) return `ابطال ${r.document_type_title}`;
  if (r.document_type_title) return r.document_type_title;
  if (r.source === 'opening') return 'سند افتتاحیه';
  if (r.source === 'closing') return 'سند اختتامیه';
  if (r.source === 'reversal') return 'سند معکوس';
  if (r.source !== 'manual') return MODULE[r.source_module] ? `سند خودکار ${MODULE[r.source_module]}` : 'سند خودکار';
  return 'سند دستی';
}
