'use server';

import { redirect } from 'next/navigation';
import { ApiError, getErrorMessage } from '@/lib/api';
import { toFa } from '@/lib/utils';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  createJournalApi, updateJournalApi, deleteJournalApi,
  promoteToTempApi, postFinalApi, downgradeToDraftApi, voidJournalApi,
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
  } = {}
): Promise<ActionResult<JournalEntry[]>> {
  try {
    const data = await apiAuthed<JournalEntry[]>('/accounting/journal', {
      tenantId,
      query: {
        fiscal_year_id: filter.fiscal_year_id,
        status: filter.status,
        from: filter.from,
        to: filter.to,
        q: filter.q,
        page: filter.page,
        per_page: 25,
      },
    });
    return { status: 'success', data };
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
      message: `سند #${toFa(created.document_number)} ساخته شد`,
      data: { id: created.id, document_number: created.document_number },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

export async function updateJournalAction(
  tenantId: string,
  id: string,
  input: JournalCreateInput
): Promise<FormState> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const updated = await updateJournalApi({ accessToken, tenantId }, id, input);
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
  id: string
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await deleteJournalApi({ accessToken, tenantId }, id);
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
  reason: string
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await voidJournalApi({ accessToken, tenantId }, id, reason);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
