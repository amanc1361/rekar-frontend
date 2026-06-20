'use server';

// تضمین تفصیلی شناور برای مشتری/تأمین‌کننده — برای انتخاب‌گر تفصیلی سند دستی.
// اگر طرف حساب هنوز تفصیلی ندارد، backend همان لحظه می‌سازد و لینک می‌کند.

import { getAccessToken } from '@/lib/auth/cookies';
import { apiFetch, getErrorMessage } from '@/lib/api';
import type { ActionResult } from '@/features/auth/types';

export type EnsuredSub = {
  id: string;
  dimension_type_id: string;
  code: string;
  name: string;
};

export async function ensureCustomerSubAction(
  tenantId: string, customerId: string,
): Promise<ActionResult<EnsuredSub>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await apiFetch<EnsuredSub>(
      `/sales/customers/${customerId}/ensure-floating-sub`,
      { method: 'POST', accessToken, tenantId },
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function ensureSupplierSubAction(
  tenantId: string, supplierId: string,
): Promise<ActionResult<EnsuredSub>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await apiFetch<EnsuredSub>(
      `/purchases/suppliers/${supplierId}/ensure-floating-sub`,
      { method: 'POST', accessToken, tenantId },
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── جستجوی طرف حساب (مشتری/تأمین‌کننده) برای انتخاب‌گر تفصیلی ─────
// از طریق HTTP به ماژول‌های فروش/خرید — بدون import مستقیم feature دیگر.

export type PartyHit = { id: string; code: string; name: string };

export async function searchPartiesAction(
  tenantId: string,
  kind: 'customer' | 'supplier',
  q: string,
): Promise<ActionResult<PartyHit[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  const path = kind === 'customer' ? '/sales/customers/search' : '/purchases/suppliers/search';
  try {
    const rows = await apiFetch<Array<{ id: string; code: string; name: string }>>(
      path, { accessToken, tenantId, query: { q } },
    );
    return {
      status: 'success',
      data: rows.map(r => ({ id: r.id, code: r.code, name: r.name })),
    };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── ساخت تفصیلی جدید به‌صورت inline (پروژه، مرکز هزینه و...) ──────

export async function createFloatingSubDirectAction(
  tenantId: string,
  input: { dimension_type_id: string; name: string },
): Promise<ActionResult<EnsuredSub>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const sub = await apiFetch<{ id: string; dimension_type_id: string; code: string; name: string }>(
      '/accounting/floating-subs',
      { method: 'POST', accessToken, tenantId, body: input },
    );
    return { status: 'success', data: sub };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
