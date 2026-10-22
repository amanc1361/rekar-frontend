'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';
import type { GeoItem, Party, PartyInput, PartyType } from './types';

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

const B = '/store/parties';
const refresh = (tenantId: string) => {
  revalidatePath(`/tenants/${tenantId}/store/parties`);
  revalidatePath(`/retail/${tenantId}/customers`);
};

export async function listPartiesAction(tenantId: string, f: { type?: PartyType | ''; q?: string; page?: number; perPage?: number } = {}) {
  return run(async () => {
    const r = await apiAuthedWithMeta<Party[]>(B, {
      tenantId, query: { type: f.type || undefined, q: f.q || undefined, page: f.page ?? 1, per_page: f.perPage ?? 50 },
    });
    return { items: r.data, total: r.meta?.total ?? r.data.length };
  });
}
/** پیشنهاد کد طرف حساب (بیشترین کد عددی + ۱) */
export async function nextPartyCodeAction(tenantId: string) {
  return run(() => apiAuthed<{ code: string }>(`${B}/next-code`, { tenantId }));
}
export async function getPartyAction(tenantId: string, id: string) {
  return run(() => apiAuthed<Party>(`${B}/${id}`, { tenantId }));
}
export async function createPartyAction(tenantId: string, body: PartyInput) {
  const r = await run(() => apiAuthed<Party>(B, { tenantId, method: 'POST', body }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function updatePartyAction(tenantId: string, id: string, body: PartyInput) {
  const r = await run(() => apiAuthed<Party>(`${B}/${id}`, { tenantId, method: 'PUT', body }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
export async function deletePartyAction(tenantId: string, id: string) {
  const r = await run(() => apiAuthed<unknown>(`${B}/${id}`, { tenantId, method: 'DELETE' }));
  if (r.status === 'success') refresh(tenantId);
  return r;
}
// جغرافیا: استان بر اساس کشور، شهر بر اساس استان (نه یکجا)
export async function countriesAction() {
  return run(() => apiAuthed<GeoItem[]>('/geo/countries', {}));
}
export async function provincesAction(countryId: number) {
  return run(() => apiAuthed<GeoItem[]>(`/geo/countries/${countryId}/provinces`, {}));
}
export async function citiesAction(provinceId: number) {
  return run(() => apiAuthed<GeoItem[]>(`/geo/provinces/${provinceId}/cities`, {}));
}
