'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  createAccountApi, updateAccountApi, deleteAccountApi, seedDefaultAccountsApi,
} from '../api';
import type { LedgerAccount, AccountTreeNode, AccountType } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';



// ── Server Component data fetching ──────────────────────────────

export async function getAccountTreeAction(
  tenantId: string
): Promise<ActionResult<AccountTreeNode[]>> {
  try {
    const data = await apiAuthed<AccountTreeNode[]>(
      '/accounting/accounts/tree',
      { tenantId }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listAccountsAction(
  tenantId: string,
  filter: {
    q?: string;
    account_type?: AccountType;
    postable?: boolean;
    active?: boolean;
  } = {}
): Promise<ActionResult<LedgerAccount[]>> {
  try {
    const query: Record<string, string | undefined> = {
      q: filter.q,
      account_type: filter.account_type,
      postable: filter.postable !== undefined ? String(filter.postable) : undefined,
      active: filter.active !== undefined ? String(filter.active) : undefined,
    };
    const data = await apiAuthed<LedgerAccount[]>('/accounting/accounts', {
      tenantId,
      query,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}



export async function getAccountAction(
  tenantId: string,
  id: string
): Promise<ActionResult<LedgerAccount>> {
  try {
    const data = await apiAuthed<LedgerAccount>(
      `/accounting/accounts/${id}`,
      { tenantId }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/**
 * resolveAccountsByCodesAction — نگاشت کد سرفصل → حساب کامل
 * برای پیش‌پرکردن AccountPicker در حالت ویرایش قالب استفاده می‌شود
 */
export async function resolveAccountsByCodesAction(
  tenantId: string,
  codes: string[]
): Promise<Record<string, LedgerAccount>> {
  const unique = Array.from(new Set(codes.filter((c) => c && c.trim())));
  const map: Record<string, LedgerAccount> = {};
  await Promise.all(
    unique.map(async (code) => {
      try {
        const data = await apiAuthed<LedgerAccount[]>('/accounting/accounts/search', {
          tenantId,
          query: { q: code, postable_only: 'false', limit: 10 },
        });
        const exact = data.find((a) => a.code === code);
        if (exact) map[code] = exact;
      } catch {
        // اگر یک کد پیدا نشد، ردیف بدون سرفصل نمایش داده می‌شود
      }
    })
  );
  return map;
}

export async function searchAccountsAction(
  tenantId: string,
  query: string,
  postableOnly = true,
  level?: number,
): Promise<ActionResult<LedgerAccount[]>> {
  try {
    const data = await apiAuthed<LedgerAccount[]>(
      '/accounting/accounts/search',
      {
        tenantId,
        query: { q: query, postable_only: String(postableOnly), level, limit: 30 },
      }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Form actions ─────────────────────────────────────────────────





import { nextAccountCodeApi } from '../api';

export async function nextAccountCodeAction(
  tenantId: string, parentId?: string
): Promise<ActionResult<string>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const r = await nextAccountCodeApi({ accessToken, tenantId }, { parent_id: parentId });
    return { status: 'success', data: r.code };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

// ── createAccountDirectAction ─────────────────────────────────────
// نسخه‌ی غیر-FormData برای ویزارد ساخت حساب (گروه ← کل ← معین).
// همان createAccountApi را با ورودی typed صدا می‌زند.

