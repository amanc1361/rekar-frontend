'use server';

import { clearSelectedFiscalYearId, readSelectedFiscalYearId } from '@/features/accounting/context/cookie';

import { revalidatePath } from 'next/cache';
import { ApiError, getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  createFiscalYearAccApi, updateFiscalYearAccApi, deleteFiscalYearAccApi,
  closeFiscalYearApi, reopenFiscalYearApi,
  getFiscalYearApi,
  closeRevenueExpenseApi,
  transferProfitLossApi,
  closeBalanceSheetApi,
  createOpeningEntryApi,
  previewCloseRevenueExpenseApi, previewTransferProfitLossApi,
  previewCloseBalanceSheetApi, type ClosingPreview,
  getClosingChecklistApi, type ClosingChecklist,
  reopenFiscalYearFullApi, type ReopenResult,
} from '../api';
import { createFiscalYearSchema } from '../validation';
import type { JournalEntry, FiscalYearAccounting } from '@/types/api';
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

export async function listFiscalYearsAction(
  tenantId: string
): Promise<ActionResult<FiscalYearAccounting[]>> {
  try {
    const data = await apiAuthed<FiscalYearAccounting[]>(
      '/accounting/fiscal-years',
      { tenantId }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getActiveFiscalYearAction(
  tenantId: string
): Promise<ActionResult<FiscalYearAccounting | null>> {
  try {
    // Honor the user's explicit selection (cookie) before falling back to
    // the backend's "active" fiscal year. This keeps every form/page using
    // the same FY as the one chosen in the top-bar switcher.
    const { readSelectedFiscalYearId } = await import('@/features/accounting/context/cookie');
    const cookieId = await readSelectedFiscalYearId(tenantId);

    if (cookieId) {
      try {
        const fy = await apiAuthed<FiscalYearAccounting>(
          `/accounting/fiscal-years/${cookieId}`,
          { tenantId }
        );
        if (fy) return { status: 'success', data: fy };
      } catch {
        // Cookie pointed to a stale/invalid FY — fall through to active
      }
    }

    const data = await apiAuthed<FiscalYearAccounting | null>(
      '/accounting/fiscal-years/active',
      { tenantId }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createFiscalYearAction(
  tenantId: string,
  _prevState: FormState,
  formData: FormData
): Promise<FormState> {
  const parsed = createFiscalYearSchema.safeParse({
    name: formData.get('name'),
    description: formData.get('description') || undefined,
    start_date: formData.get('start_date'),
    end_date: formData.get('end_date'),
  });

  if (!parsed.success) return zodErrorToFormState(parsed.error);

  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const created = await createFiscalYearAccApi(
      { accessToken, tenantId },
      {
        name: parsed.data.name,
        description: parsed.data.description,
        start_date: parsed.data.start_date,
        end_date: parsed.data.end_date,
      }
    );
    // ابطال cache روی تمام لایه‌های accounting تا hint دوره مالی فعال محو شود
    revalidatePath(`/tenants/${tenantId}`, 'layout');
    return {
      ok: true,
      message: 'دوره مالی با موفقیت ساخته شد',
      data: { id: created.id, name: created.name },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

export async function updateFiscalYearAction(
  tenantId: string,
  id: string,
  input: { name: string; description?: string; start_date: string; end_date: string }
): Promise<ActionResult<FiscalYearAccounting>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    const data = await updateFiscalYearAccApi({ accessToken, tenantId }, id, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteFiscalYearAction(
  tenantId: string,
  id: string
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await deleteFiscalYearAccApi({ accessToken, tenantId }, id);
    // اگر سال حذف‌شده همان سال انتخاب‌شده‌ی سوییچر بود، انتخاب پاک می‌شود تا
    // صفحه‌ها به سال فعال برگردند (وگرنه با شناسه‌ی سال حذف‌شده کار می‌کردند)
    if ((await readSelectedFiscalYearId(tenantId)) === id) await clearSelectedFiscalYearId(tenantId);
    revalidatePath(`/tenants/${tenantId}`, 'layout');
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function closeFiscalYearAction(
  tenantId: string,
  id: string
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await closeFiscalYearApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function reopenFiscalYearAction(
  tenantId: string,
  id: string
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await reopenFiscalYearApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Closing Workflow Actions ─────────────────────────────────────

export async function closeRevenueExpenseAction(
  tenantId: string,
  fyId: string,
): Promise<ActionResult<JournalEntry>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await closeRevenueExpenseApi({ accessToken, tenantId }, fyId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function transferProfitLossAction(
  tenantId: string,
  fyId: string,
): Promise<ActionResult<JournalEntry>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await transferProfitLossApi({ accessToken, tenantId }, fyId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function closeBalanceSheetAction(
  tenantId: string,
  fyId: string,
): Promise<ActionResult<JournalEntry>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await closeBalanceSheetApi({ accessToken, tenantId }, fyId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createOpeningEntryAction(
  tenantId: string,
  closedFyId: string,
  nextFyId: string,
): Promise<ActionResult<JournalEntry>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createOpeningEntryApi({ accessToken, tenantId }, closedFyId, nextFyId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getFiscalYearAction(
  tenantId: string,
  id: string,
): Promise<ActionResult<FiscalYearAccounting>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getFiscalYearApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Preview actions ──────────────────────────────────────────────

export async function previewCloseRevenueExpenseAction(
  tenantId: string,
  fyId: string
): Promise<ActionResult<ClosingPreview>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await previewCloseRevenueExpenseApi({ accessToken, tenantId }, fyId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function previewTransferProfitLossAction(
  tenantId: string,
  fyId: string
): Promise<ActionResult<ClosingPreview>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await previewTransferProfitLossApi({ accessToken, tenantId }, fyId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function previewCloseBalanceSheetAction(
  tenantId: string,
  fyId: string
): Promise<ActionResult<ClosingPreview>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await previewCloseBalanceSheetApi({ accessToken, tenantId }, fyId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Checklist + Full Reopen ──────────────────────────────────────

export async function getClosingChecklistAction(
  tenantId: string,
  fyId: string,
): Promise<ActionResult<ClosingChecklist>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getClosingChecklistApi({ accessToken, tenantId }, fyId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function reopenFiscalYearFullAction(
  tenantId: string,
  fyId: string,
): Promise<ActionResult<ReopenResult>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await reopenFiscalYearFullApi({ accessToken, tenantId }, fyId);
    revalidatePath('/tenants');
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
