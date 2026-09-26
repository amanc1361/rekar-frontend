'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type {
  TrialBalanceReport, GLReport, SLReport, FSLReport, JLRow,
  BalanceSheetReport, PnLReport, AccountBrowseNode, FloatingTBReport, AgingReport } from '@/types/api';
import type { CashFlowReport, CashFlowMethod } from '../api';
import type { ActionResult } from '@/features/auth/types';

type Filter = {
  fiscal_year_id: string;
  from_date?: string;
  to_date?: string;
  include_non_final?: boolean;
  include_final?: boolean;
  level?: number;
  limit?: number;
  offset?: number;
  from_doc?: number;
  to_doc?: number;
};

function filterQuery(filter: Filter): Record<string, string | undefined> {
  return {
    fiscal_year_id: filter.fiscal_year_id,
    from_date: filter.from_date,
    to_date: filter.to_date,
    include_non_final: String(filter.include_non_final ?? false),
    include_final: String(filter.include_final ?? true),
    level: filter.level && filter.level > 0 ? String(filter.level) : undefined,
    limit: filter.limit && filter.limit > 0 ? String(filter.limit) : undefined,
    offset: filter.offset && filter.offset > 0 ? String(filter.offset) : undefined,
    from_doc: filter.from_doc && filter.from_doc > 0 ? String(filter.from_doc) : undefined,
    to_doc: filter.to_doc && filter.to_doc > 0 ? String(filter.to_doc) : undefined,
  };
}

export async function trialBalanceAction(
  tenantId: string,
  filter: Filter
): Promise<ActionResult<TrialBalanceReport>> {
  try {
    const data = await apiAuthed<TrialBalanceReport>(
      '/accounting/reports/trial-balance',
      { tenantId, query: filterQuery(filter) }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function generalLedgerAction(
  tenantId: string,
  accountId: string,
  filter: Filter
): Promise<ActionResult<GLReport>> {
  try {
    const data = await apiAuthed<GLReport>(
      `/accounting/reports/general-ledger/${accountId}`,
      { tenantId, query: filterQuery(filter) }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function subsidiaryLedgerAction(
  tenantId: string,
  accountId: string,
  /** نوع تفصیلی؛ خالی = همه‌ی انواع */
  tafsiliType: number | null | undefined,
  filter: Filter
): Promise<ActionResult<SLReport>> {
  try {
    const data = await apiAuthed<SLReport>(
      `/accounting/reports/subsidiary-ledger/${accountId}`,
      { tenantId, query: { ...filterQuery(filter), tafsili_type: tafsiliType != null ? String(tafsiliType) : undefined } }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function floatingSubLedgerAction(
  tenantId: string,
  floatingSubId: string,
  filter: Filter
): Promise<ActionResult<FSLReport>> {
  try {
    const data = await apiAuthed<FSLReport>(
      `/accounting/reports/floating-sub-ledger/${floatingSubId}`,
      { tenantId, query: filterQuery(filter) }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function journalLedgerAction(
  tenantId: string,
  filter: Filter
): Promise<ActionResult<JLRow[]>> {
  try {
    const data = await apiAuthed<JLRow[]>(
      '/accounting/reports/journal-ledger',
      { tenantId, query: filterQuery(filter) }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function balanceSheetAction(
  tenantId: string,
  fiscalYearId: string,
  asOfDate: string,
  includeNonFinal = false,
  includeFinal = true,
): Promise<ActionResult<BalanceSheetReport>> {
  try {
    const data = await apiAuthed<BalanceSheetReport>(
      '/accounting/reports/balance-sheet',
      {
        tenantId,
        query: {
          fiscal_year_id: fiscalYearId,
          as_of_date: asOfDate,
          include_non_final: String(includeNonFinal),
          include_final: String(includeFinal),
        },
      }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function profitLossAction(
  tenantId: string,
  fiscalYearId: string,
  fromDate: string,
  toDate: string,
  includeNonFinal = false,
  compare?: { fromDate: string; toDate: string; fiscalYearId?: string },
  includeFinal = true,
): Promise<ActionResult<PnLReport>> {
  try {
    const data = await apiAuthed<PnLReport>(
      '/accounting/reports/profit-loss',
      {
        tenantId,
        query: {
          fiscal_year_id: fiscalYearId,
          from_date: fromDate,
          to_date: toDate,
          include_non_final: String(includeNonFinal),
          include_final: String(includeFinal),
          compare_from_date: compare?.fromDate || undefined,
          compare_to_date: compare?.toDate || undefined,
          compare_fiscal_year_id: compare?.fiscalYearId || undefined,
        },
      }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function cashFlowAction(
  tenantId: string,
  fiscalYearId: string,
  fromDate: string,
  toDate: string,
  method: CashFlowMethod = 'indirect'
): Promise<ActionResult<CashFlowReport>> {
  try {
    const data = await apiAuthed<CashFlowReport>(
      '/accounting/reports/cash-flow',
      {
        tenantId,
        query: {
          fiscal_year_id: fiscalYearId,
          from_date: fromDate,
          to_date: toDate,
          method,
        },
      }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function accountBrowseAction(
  tenantId: string,
  filter: Filter
): Promise<ActionResult<AccountBrowseNode[]>> {
  try {
    const data = await apiAuthed<AccountBrowseNode[]>(
      '/accounting/reports/account-browse',
      { tenantId, query: filterQuery(filter) }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// مانده‌ی یک حساب خاص — برای فرم دریافت/پرداخت
export type AccountBalanceResult = {
  account_id: string;
  closing_debit: string;
  closing_credit: string;
  net_balance: string;
  nature: 'debit' | 'credit' | 'zero';
};

export async function accountBalanceAction(
  tenantId: string,
  accountId: string,
  fiscalYearId: string,
): Promise<ActionResult<AccountBalanceResult>> {
  try {
    const data = await apiAuthed<AccountBalanceResult>(
      '/accounting/reports/account-balance',
      { tenantId, query: { account_id: accountId, fiscal_year_id: fiscalYearId } },
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── تراز تفصیلی شناور ───────────────────────────────────────────
export async function floatingTrialBalanceAction(
  tenantId: string,
  filter: Filter,
  tafsiliType: number | null | undefined,
  accountId?: string | null,
): Promise<ActionResult<FloatingTBReport>> {
  try {
    const data = await apiAuthed<FloatingTBReport>('/accounting/reports/floating-trial-balance', {
      tenantId,
      query: { ...filterQuery(filter), tafsili_type: tafsiliType != null ? String(tafsiliType) : undefined, account_id: accountId || undefined },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── سن مطالبات / بدهی‌ها ─────────────────────────────────────────
export async function agingAction(
  tenantId: string,
  fiscalYearId: string,
  accountId: string,
  tafsiliType: number | null | undefined,
  asOfDate: string,
  direction: 'receivable' | 'payable',
  includeNonFinal = false,
): Promise<ActionResult<AgingReport>> {
  try {
    const data = await apiAuthed<AgingReport>('/accounting/reports/aging', {
      tenantId,
      query: {
        fiscal_year_id: fiscalYearId, account_id: accountId, tafsili_type: tafsiliType != null ? String(tafsiliType) : undefined,
        as_of_date: asOfDate, direction, include_non_final: includeNonFinal ? 'true' : undefined,
      },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
