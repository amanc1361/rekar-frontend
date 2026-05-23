'use server';

import { ApiError, getErrorMessage } from '@/lib/api';
import { toFa } from '@/lib/utils';
import { getAccessToken } from '@/lib/auth/cookies';
import { copyJournalApi, reverseJournalApi } from '../api';
import type { JournalEntry } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';
import type { FormState } from './types';

function errorToFormState(e: unknown): FormState {
  if (e instanceof ApiError && e.isValidation) {
    return { ok: false, message: getErrorMessage(e), fieldErrors: e.details };
  }
  return { ok: false, message: getErrorMessage(e) };
}

export async function copyJournalAction(
  tenantId: string,
  sourceId: string,
  input: {
    target_fiscal_year_id: string;
    new_entry_date: string;
    new_description?: string;
    copy_reference?: boolean;
  }
): Promise<FormState> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const created = await copyJournalApi({ accessToken, tenantId }, sourceId, input);
    return {
      ok: true,
      message: `سند کپی شد — شماره: #${toFa(created.document_number)}`,
      data: { id: created.id, document_number: created.document_number },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

export async function reverseJournalAction(
  tenantId: string,
  sourceId: string,
  input: { reversal_date: string; reason: string }
): Promise<FormState> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const created = await reverseJournalApi({ accessToken, tenantId }, sourceId, input);
    return {
      ok: true,
      message: `سند معکوس ساخته شد — شماره: #${toFa(created.document_number)}`,
      data: { id: created.id, document_number: created.document_number },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}
