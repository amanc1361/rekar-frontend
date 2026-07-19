'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import {
  softDeleteJournalApi, restoreJournalApi, listDeletedJournalsApi,
  getNumberingGapsApi, compactNumberingApi, renumberByDateApi,
  type DeletedListResult, type GapReport, type CompactResult, type SoftDeleteResult,
} from '../api';
import type { ActionResult } from '@/features/auth/types';

// ── Soft Delete ──────────────────────────────────────────────────

export async function softDeleteJournalAction(
  tenantId: string,
  entryId: string,
  reason: string,
  renumber = false,
): Promise<ActionResult<SoftDeleteResult>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await softDeleteJournalApi({ accessToken, tenantId }, entryId, reason, renumber);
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

export async function getNumberingGapsAction(
  tenantId: string,
  fyId: string,
): Promise<ActionResult<GapReport>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getNumberingGapsApi({ accessToken, tenantId }, fyId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function compactNumberingAction(
  tenantId: string,
  fyId: string,
): Promise<ActionResult<CompactResult>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await compactNumberingApi({ accessToken, tenantId }, fyId);
    revalidatePath(`/tenants/${tenantId}/accounting/journal`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function renumberByDateAction(
  tenantId: string,
  fyId: string,
  from: string,
  to: string,
): Promise<ActionResult<CompactResult>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await renumberByDateApi({ accessToken, tenantId }, fyId, from, to);
    revalidatePath(`/tenants/${tenantId}/accounting/journal`);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
