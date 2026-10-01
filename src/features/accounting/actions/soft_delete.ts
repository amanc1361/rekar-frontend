'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import { softDeleteJournalApi, restoreJournalApi, listDeletedJournalsApi, type DeletedListResult, type GapReport, type CompactResult, type SoftDeleteResult } from '../api';
import type { ActionResult } from '@/features/auth/types';

// ── Soft Delete ──────────────────────────────────────────────────

export async function softDeleteJournalAction(
  tenantId: string,
  entryId: string,
  reason: string,
  renumber = false,
  confirmAuto = false,
): Promise<ActionResult<SoftDeleteResult>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await softDeleteJournalApi({ accessToken, tenantId }, entryId, reason, renumber, confirmAuto);
    revalidatePath(`/tenants/${tenantId}/accounting/journal`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function restoreJournalAction(
  tenantId: string,
  entryId: string,
): Promise<ActionResult<{ restored: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await restoreJournalApi({ accessToken, tenantId }, entryId);
    revalidatePath(`/tenants/${tenantId}/accounting/journal`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listDeletedJournalsAction(
  tenantId: string,
  params?: { fyId?: string; page?: number; perPage?: number },
): Promise<ActionResult<DeletedListResult>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listDeletedJournalsApi({ accessToken, tenantId }, params);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Numbering ─────────────────────────────────────────────────────




export type BulkDeleteResult = {
  deleted: number;
  errors: { entry_id: string; message: string }[];
};

/**
 * حذف نرم گروهی — اسناد به «اسناد حذف‌شده» می‌روند و قابل بازیابی‌اند.
 * سند دائم در سرور رد می‌شود و در errors گزارش می‌شود.
 */
export async function bulkDeleteJournalsAction(
  tenantId: string,
  entryIds: string[],
  reason: string,
  confirmAuto = false,
): Promise<ActionResult<BulkDeleteResult>> {
  try {
    const data = await apiAuthed<BulkDeleteResult>(`/accounting/journal/bulk-delete${confirmAuto ? '?confirm_auto=1' : ''}`, {
      tenantId,
      method: 'POST',
      body: { entry_ids: entryIds, reason },
    });
    revalidatePath(`/tenants/${tenantId}/accounting/journal`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
