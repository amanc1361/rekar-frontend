'use server';

import { ApiError, getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  createRecurringApi, updateRecurringApi, deleteRecurringApi, runDueRecurringApi,
  type RecurringInput,
} from '../api';
import type { RecurringEntry, RunDueResponse } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';
import type { FormState } from './types';

function errorToFormState(e: unknown): FormState {
  if (e instanceof ApiError && e.isValidation) {
    return { ok: false, message: getErrorMessage(e), fieldErrors: e.details };
  }
  return { ok: false, message: getErrorMessage(e) };
}

export async function listRecurringAction(
  tenantId: string,
  activeOnly = false
): Promise<ActionResult<RecurringEntry[]>> {
  try {
    const data = await apiAuthed<RecurringEntry[]>('/accounting/recurring', {
      tenantId,
      query: { active_only: activeOnly ? 'true' : undefined },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createRecurringAction(
  tenantId: string,
  input: {
    template_id: string;
    name: string;
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    day_of_month?: number;
    day_of_week?: number;
    start_date: string;
    end_date?: string;
    variable_values?: Record<string, string>;
  }
): Promise<FormState> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const created = await createRecurringApi({ accessToken, tenantId }, input);
    return {
      ok: true,
      message: 'سند دوره‌ای با موفقیت ساخته شد',
      data: { id: created.id, name: created.name },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

export async function updateRecurringAction(
  tenantId: string,
  id: string,
  input: RecurringInput
): Promise<FormState> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const updated = await updateRecurringApi({ accessToken, tenantId }, id, input);
    return {
      ok: true,
      message: 'سند دوره‌ای با موفقیت ویرایش شد',
      data: { id: updated.id, name: updated.name },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

export async function deleteRecurringAction(
  tenantId: string,
  id: string
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await deleteRecurringApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function runDueRecurringAction(
  tenantId: string
): Promise<ActionResult<RunDueResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    const data = await runDueRecurringApi({ accessToken, tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
