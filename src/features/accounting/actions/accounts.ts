'use server';

import { ApiError, getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  createAccountApi, updateAccountApi, deleteAccountApi, seedDefaultAccountsApi,
} from '../api';
import { createAccountSchema } from '../validation';
import type { LedgerAccount, AccountTreeNode, AccountType } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';
import type { FormState } from './types';

function zodErrorToFormState(error: import('zod').ZodError): FormState {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const path = issue.path.join('.');
    if (path && !fieldErrors[path]) fieldErrors[path] = issue.message;
  }
  return { ok: false, message: 'لطفاً موارد قرمز را اصلاح کنید', fieldErrors };
}

function errorToFormState(e: unknown): FormState {
  if (e instanceof ApiError && e.isValidation) {
    return { ok: false, message: getErrorMessage(e), fieldErrors: e.details };
  }
  return { ok: false, message: getErrorMessage(e) };
}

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
  postableOnly = true
): Promise<ActionResult<LedgerAccount[]>> {
  try {
    const data = await apiAuthed<LedgerAccount[]>(
      '/accounting/accounts/search',
      {
        tenantId,
        query: { q: query, postable_only: String(postableOnly), limit: 30 },
      }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Form actions ─────────────────────────────────────────────────

export async function createAccountAction(
  tenantId: string,
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = createAccountSchema.safeParse({
    parent_id: formData.get('parent_id'),
    code: formData.get('code'),
    name: formData.get('name'),
    description: formData.get('description'),
    account_type: formData.get('account_type'),
    is_postable: formData.get('is_postable') === 'on',
    required_dimensions: formData.getAll('required_dimensions').map(String),
  });

  if (!parsed.success) return zodErrorToFormState(parsed.error);

  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const created = await createAccountApi(
      { accessToken, tenantId },
      {
        parent_id: parsed.data.parent_id || null,
        code: parsed.data.code,
        name: parsed.data.name,
        description: parsed.data.description ?? '',
        account_type: parsed.data.account_type,
        is_postable: parsed.data.is_postable,
        required_dimensions: parsed.data.required_dimensions ?? [],
      }
    );
    return {
      ok: true,
      message: 'سرفصل با موفقیت ساخته شد',
      data: { id: created.id, code: created.code },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

export async function deleteAccountAction(
  tenantId: string,
  id: string
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await deleteAccountApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateAccountAction(
  tenantId: string,
  id: string,
  input: { name?: string; description?: string; is_active: boolean }
): Promise<ActionResult<LedgerAccount>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    const updated = await updateAccountApi({ accessToken, tenantId }, id, input);
    return { status: 'success', data: updated };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function seedDefaultAccountsAction(
  tenantId: string
): Promise<ActionResult<{ message: string }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    const data = await seedDefaultAccountsApi({ accessToken, tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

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

export async function createAccountDirectAction(
  tenantId: string,
  input: {
    parent_id?: string | null;
    code: string;
    name: string;
    description?: string;
    account_type: AccountType;
    nature?: 'debit' | 'credit';
    is_postable: boolean;
    required_dimensions?: string[];
  },
): Promise<ActionResult<LedgerAccount>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const created = await createAccountApi({ accessToken, tenantId }, input);
    return { status: 'success', data: created };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
