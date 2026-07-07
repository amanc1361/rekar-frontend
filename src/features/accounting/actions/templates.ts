'use server';

import { ApiError, getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  createTemplateApi, updateTemplateApi, deleteTemplateApi, expandTemplateApi,
  type CreateTemplateInput,
} from '../api';
import type { EntryTemplate, JournalEntry } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';
import type { FormState } from './types';

function errorToFormState(e: unknown): FormState {
  if (e instanceof ApiError && e.isValidation) {
    return { ok: false, message: getErrorMessage(e), fieldErrors: e.details };
  }
  return { ok: false, message: getErrorMessage(e) };
}

export async function listTemplatesAction(
  tenantId: string,
  activeOnly = false
): Promise<ActionResult<EntryTemplate[]>> {
  try {
    const data = await apiAuthed<EntryTemplate[]>('/accounting/templates', {
      tenantId,
      query: { active_only: activeOnly ? 'true' : undefined },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getTemplateAction(
  tenantId: string,
  id: string
): Promise<ActionResult<EntryTemplate>> {
  try {
    const data = await apiAuthed<EntryTemplate>(`/accounting/templates/${id}`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createTemplateAction(
  tenantId: string,
  input: CreateTemplateInput
): Promise<FormState> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const created = await createTemplateApi({ accessToken, tenantId }, input);
    return {
      ok: true,
      message: 'قالب با موفقیت ساخته شد',
      data: { id: created.id, name: created.name },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

export async function updateTemplateAction(
  tenantId: string,
  id: string,
  input: CreateTemplateInput
): Promise<FormState> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const updated = await updateTemplateApi({ accessToken, tenantId }, id, input);
    return {
      ok: true,
      message: 'قالب با موفقیت ویرایش شد',
      data: { id: updated.id, name: updated.name },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

export async function deleteTemplateAction(
  tenantId: string,
  id: string
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    await deleteTemplateApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function expandTemplateAction(
  tenantId: string,
  templateId: string,
  input: {
    fiscal_year_id: string;
    entry_date: string;
    description?: string;
    variable_values?: Record<string, string>;
  }
): Promise<FormState> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const created = await expandTemplateApi(
      { accessToken, tenantId },
      templateId,
      input
    );
    return {
      ok: true,
      message: `سند #${created.document_number} از قالب ساخته شد`,
      data: { id: created.id, document_number: created.document_number },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}
