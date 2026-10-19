'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';

// ── تنظیم حساب قالب‌های سند خودکار برای شرکت جاری ─────────────────────

export type EffectivePostingLine = {
  document_type_id: string;
  document_type_code: string;
  document_type_title: string;
  line_id: string;
  line_title: string;
  sequence: number;
  posting_side: 'debit' | 'credit';
  amount_key: string;
  detail_source: 'none' | 'fixed' | 'from_request';
  detail_key?: string;
  default_moen_code: string;
  default_moen_name: string;
  default_kol_code: string;
  default_kol_name: string;
  default_tafsili_code?: string;
  default_tafsili_name?: string;
  effective_moen_id: string | null;
  effective_moen_code: string;
  effective_moen_name: string;
  effective_tafsili_id?: string | null;
  overridden: boolean;
  /** حساب پیش‌فرض در کدینگ این شرکت نیست و تنظیم هم نشده؛ ثبت سند شکست می‌خورد */
  missing: boolean;
};

const page = (tenantId: string) => `/tenants/${tenantId}/accounting/posting-settings`;

export async function listPostingSettingsAction(tenantId: string): Promise<ActionResult<EffectivePostingLine[]>> {
  try {
    return { status: 'success', data: await apiAuthed<EffectivePostingLine[]>('/accounting/posting/settings', { tenantId }) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function setPostingOverrideAction(
  tenantId: string,
  lineId: string,
  body: { moen_id: string; tafsili_id?: string | null },
): Promise<ActionResult<null>> {
  try {
    await apiAuthed(`/accounting/posting/settings/${lineId}`, { tenantId, method: 'PUT', body });
    revalidatePath(page(tenantId));
    return { status: 'success', data: null };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function resetPostingOverrideAction(tenantId: string, lineId: string): Promise<ActionResult<null>> {
  try {
    await apiAuthed(`/accounting/posting/settings/${lineId}`, { tenantId, method: 'DELETE' });
    revalidatePath(page(tenantId));
    return { status: 'success', data: null };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
