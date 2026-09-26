'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';
import type { LedgerAccount } from '@/types/api';

// ── کدینگ چهارسطحی: تعریف و ویرایش کل و معین ────────────────────────
// نوع حساب و ماهیت داخلی را سرور از والد استنتاج می‌کند؛ اینجا فقط آنچه
// کاربر واقعاً انتخاب می‌کند فرستاده می‌شود.

const coaPath = (tenantId: string) => `/tenants/${tenantId}/accounting/coa`;

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createLedgerAccountAction(
  tenantId: string,
  input: {
    parent_id: string;
    name: string;
    description?: string;
    code?: string; // خالی = کد بعدی خودکار
    atr?: 1 | 2 | 3; // الزامی برای کل
    tafsili_type_ids?: number[]; // فقط معین
  },
): Promise<ActionResult<LedgerAccount>> {
  const r = await run(() =>
    apiAuthed<LedgerAccount>('/accounting/accounts', { tenantId, method: 'POST', body: input }),
  );
  if (r.status === 'success') revalidatePath(coaPath(tenantId));
  return r;
}

export async function updateLedgerAccountAction(
  tenantId: string,
  id: string,
  input: {
    name: string;
    description?: string;
    is_active: boolean;
    atr?: 1 | 2 | 3; // فقط کل
    confirm_reserved?: boolean; // کاربر هشدار سرفصل رزرو را تأیید کرده
  },
): Promise<ActionResult<LedgerAccount>> {
  const r = await run(() =>
    apiAuthed<LedgerAccount>(`/accounting/accounts/${id}`, { tenantId, method: 'PUT', body: input }),
  );
  if (r.status === 'success') revalidatePath(coaPath(tenantId));
  return r;
}

export async function deleteLedgerAccountAction(
  tenantId: string,
  id: string,
  confirmReserved = false,
): Promise<ActionResult<null>> {
  const r = await run(async () => {
    await apiAuthed<unknown>(`/accounting/accounts/${id}`, {
      tenantId,
      method: 'DELETE',
      query: { confirm_reserved: confirmReserved ? 'true' : undefined },
    });
    return null;
  });
  if (r.status === 'success') revalidatePath(coaPath(tenantId));
  return r;
}
