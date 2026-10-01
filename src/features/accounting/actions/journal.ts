'use server';

import { redirect } from 'next/navigation';
import { ApiError, getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import {
  createJournalApi, updateJournalApi, deleteJournalApi,
  promoteToTempApi, postFinalApi, downgradeToDraftApi, voidJournalApi,
  bulkPromoteApi, type BulkPromoteParams, type BulkPromoteResult,
  type JournalCreateInput,
} from '../api';
import type { JournalEntry } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';
import type { FormState } from './types';

function errorToFormState(e: unknown): FormState {
  if (e instanceof ApiError && e.isValidation) {
    return { ok: false, message: getErrorMessage(e), fieldErrors: e.details };
  }
  return { ok: false, message: getErrorMessage(e) };
}

// ── Data fetching ────────────────────────────────────────────────

export async function listJournalsAction(
  tenantId: string,
  filter: {
    fiscal_year_id?: string;
    status?: string;
    from?: string;
    to?: string;
    q?: string;
    page?: number;
    sort_by?: string;
    sort_dir?: string;
  } = {}
): Promise<ActionResult<JournalEntry[]> & { meta?: { page: number; per_page: number; total: number } }> {
  try {
    const { data, meta } = await apiAuthedWithMeta<JournalEntry[]>('/accounting/journal', {
      tenantId,
      query: {
        fiscal_year_id: filter.fiscal_year_id,
        status: filter.status,
        from: filter.from,
        to: filter.to,
        q: filter.q,
        page: filter.page,
        per_page: 25,
        sort_by: filter.sort_by,
        sort_dir: filter.sort_dir,
      },
    });
    return { status: 'success', data, meta };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getJournalAction(
  tenantId: string,
  id: string
): Promise<ActionResult<JournalEntry>> {
  try {
    const data = await apiAuthed<JournalEntry>(`/accounting/journal/${id}`, {
      tenantId,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Mutations ────────────────────────────────────────────────────

export async function createJournalAction(
  tenantId: string,
  input: JournalCreateInput
): Promise<FormState> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const created = await createJournalApi({ accessToken, tenantId }, input);
    return {
      ok: true,
      message: `سند #${created.document_number} ساخته شد`,
      data: { id: created.id, document_number: created.document_number },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

export async function updateJournalAction(
  tenantId: string,
  id: string,
  input: JournalCreateInput,
  confirmAuto = false,
): Promise<FormState> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const updated = await updateJournalApi({ accessToken, tenantId }, id, input, confirmAuto);
    return {
      ok: true,
      message: 'سند به‌روزرسانی شد',
      data: { id: updated.id },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

export async function deleteJournalAction(
  tenantId: string,
  id: string,
  confirmAuto = false,
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await deleteJournalApi({ accessToken, tenantId }, id, confirmAuto);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function promoteToTempAction(
  tenantId: string,
  id: string
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await promoteToTempApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function postFinalAction(
  tenantId: string,
  id: string
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await postFinalApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function downgradeToDraftAction(
  tenantId: string,
  id: string
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await downgradeToDraftApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function voidJournalAction(
  tenantId: string,
  id: string,
  reason: string,
  confirmAuto = false,
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await voidJournalApi({ accessToken, tenantId }, id, reason, confirmAuto);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function bulkPromoteJournalsAction(
  tenantId: string,
  params: BulkPromoteParams,
): Promise<ActionResult<BulkPromoteResult>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    const data = await bulkPromoteApi({ accessToken, tenantId }, params);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
