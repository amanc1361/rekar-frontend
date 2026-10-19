'use server';

// حساب‌های نقدی خزانه‌داری برای صندوق فروشگاهی و POS (ماژول قدیمی «صندوق و بانک» حذف شد؛ جایگزین: خزانه‌داری)
import type { ActionResult } from '@/features/auth/types';
import { listAccountsAction } from '../core/actions';

export type CashAccountOption = { id: string; code: string; name: string; bank_name: string; account_number: string };

/** صندوق‌ها (kind=cash) یا حساب‌های بانکی (kind=bank) فعال خزانه‌داری، به شکل گزینه‌ی انتخاب */
export async function listCashAccountOptionsAction(tenantId: string, kind: 'cash' | 'bank'): Promise<ActionResult<CashAccountOption[]>> {
  const r = await listAccountsAction(tenantId, kind, true);
  if (r.status === 'error') return r;
  return { status: 'success', data: r.data.map((a) => ({ id: a.id, code: a.code, name: a.title, bank_name: a.bank_name, account_number: a.account_number })) };
}
