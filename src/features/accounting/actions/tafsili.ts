'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';
import type { Tafsili, TafsiliType } from '@/types/api';

// ── سرفصل تفصیلی (سطح چهارم کدینگ) ─────────────────────────────────

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listTafsiliTypesAction(tenantId: string): Promise<ActionResult<TafsiliType[]>> {
  return run(() => apiAuthed<TafsiliType[]>('/accounting/tafsili-types', { tenantId }));
}

export async function listTafsilisAction(
  tenantId: string,
  filter: { tafsiliType?: number; moenId?: string; q?: string; activeOnly?: boolean; limit?: number } = {},
): Promise<ActionResult<Tafsili[]>> {
  return run(() =>
    apiAuthed<Tafsili[]>('/accounting/tafsilis', {
      tenantId,
      query: {
        tafsili_type: filter.tafsiliType !== undefined ? String(filter.tafsiliType) : undefined,
        moen_id: filter.moenId,
        q: filter.q || undefined,
        active_only: filter.activeOnly ? 'true' : undefined,
        limit: filter.limit ? String(filter.limit) : undefined,
      },
    }),
  );
}

/** تفصیلی‌هایی که روی این معین قابل ثبت‌اند — برای انتخابگر ردیف سند */
export async function accessibleTafsilisAction(
  tenantId: string,
  moenId: string,
  q = '',
): Promise<ActionResult<Tafsili[]>> {
  return run(() =>
    apiAuthed<Tafsili[]>('/accounting/tafsilis/accessible', {
      tenantId,
      query: { moen_id: moenId, q: q || undefined, limit: '30' },
    }),
  );
}

export async function createTafsiliAction(
  tenantId: string,
  input: { type_id: number; moen_id?: string | null; code?: string; name: string },
): Promise<ActionResult<Tafsili>> {
  const r = await run(() =>
    apiAuthed<Tafsili>('/accounting/tafsilis', { tenantId, method: 'POST', body: input }),
  );
  if (r.status === 'success') revalidatePath(`/tenants/${tenantId}/accounting/coa`);
  return r;
}

export async function updateTafsiliAction(
  tenantId: string,
  id: string,
  input: { name: string; is_active: boolean },
): Promise<ActionResult<Tafsili>> {
  const r = await run(() =>
    apiAuthed<Tafsili>(`/accounting/tafsilis/${id}`, { tenantId, method: 'PUT', body: input }),
  );
  if (r.status === 'success') revalidatePath(`/tenants/${tenantId}/accounting/coa`);
  return r;
}

export async function deleteTafsiliAction(tenantId: string, id: string): Promise<ActionResult<{ deleted: boolean }>> {
  const r = await run(() =>
    apiAuthed<{ deleted: boolean }>(`/accounting/tafsilis/${id}`, { tenantId, method: 'DELETE' }),
  );
  if (r.status === 'success') revalidatePath(`/tenants/${tenantId}/accounting/coa`);
  return r;
}

export async function getMoenTafsiliTypesAction(
  tenantId: string,
  moenId: string,
): Promise<ActionResult<{ type_ids: number[] }>> {
  return run(() => apiAuthed<{ type_ids: number[] }>(`/accounting/accounts/${moenId}/tafsili-types`, { tenantId }));
}

export async function setMoenTafsiliTypesAction(
  tenantId: string,
  moenId: string,
  typeIds: number[],
): Promise<ActionResult<{ type_ids: number[] }>> {
  const r = await run(() =>
    apiAuthed<{ type_ids: number[] }>(`/accounting/accounts/${moenId}/tafsili-types`, {
      tenantId,
      method: 'PUT',
      body: { type_ids: typeIds },
    }),
  );
  if (r.status === 'success') revalidatePath(`/tenants/${tenantId}/accounting/coa`);
  return r;
}
