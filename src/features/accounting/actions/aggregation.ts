'use server';

import { revalidatePath } from 'next/cache';
import { apiAuthed } from '@/lib/auth/session';
import { ApiError, getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { aggregateEntriesApi } from '../api';
import type { AggregateResult } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';
import type { FormState } from './types';

function errorToFormState(e: unknown): FormState {
  if (e instanceof ApiError && e.isValidation) {
    return { ok: false, message: getErrorMessage(e), fieldErrors: e.details };
  }
  return { ok: false, message: getErrorMessage(e) };
}

export async function aggregateEntriesAction(
  tenantId: string,
  input: {
    fiscal_year_id: string;
    status?: 'draft' | 'temp' | 'final';
    // یکی از سه حالت: بازه‌ی تاریخ، بازه‌ی شماره، یا اسناد انتخاب‌شده
    from_date?: string;
    to_date?: string;
    from_number?: number;
    to_number?: number;
    entry_ids?: string[];
    period: 'daily' | 'weekly' | 'monthly';
    description: string;
    only_account_id?: string;
  }
): Promise<FormState> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { ok: false, message: 'لطفاً مجدداً وارد شوید' };

  try {
    const result = await aggregateEntriesApi({ accessToken, tenantId }, input);
    revalidatePath(`/tenants/${tenantId}/accounting/journal`);
    revalidatePath(`/tenants/${tenantId}/accounting/dashboard`);
    revalidatePath(`/tenants/${tenantId}`);
    return {
      ok: true,
      message: `سند ادغامی #${result.aggregate_entry.document_number} از ${result.source_count} سند ساخته شد`,
      data: {
        id: result.aggregate_entry.id,
        document_number: result.aggregate_entry.document_number,
        source_count: result.source_count,
      },
    };
  } catch (e) {
    return errorToFormState(e);
  }
}

export async function undoAggregationAction(tenantId: string,entryId: string): Promise<ActionResult<{restored:number}>> {
 try {
  const data=await apiAuthed<{restored:number}>(`/accounting/aggregations/${entryId}/undo`,{tenantId,method:'POST'});
  revalidatePath(`/tenants/${tenantId}/accounting/journal`);
  revalidatePath(`/tenants/${tenantId}/accounting/dashboard`);
  return {status:'success',data};
 } catch(e) { return {status:'error',message:getErrorMessage(e)}; }
}
