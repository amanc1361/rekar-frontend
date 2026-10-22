import 'server-only';
import { getActiveFiscalYearAction, listFiscalYearsAction } from '@/features/accounting/actions';
import type { ActionResult } from '@/features/auth/types';
import type { FiscalYearAccounting } from '@/types/api';

/** انتخاب قابل پیش‌بینی سال کاری فروشگاه؛ سال شامل امروز مقدم است و سپس جدیدترین سال باز. */
export function selectRetailFiscalYear(years: FiscalYearAccounting[], today: string): FiscalYearAccounting | null {
  const open = years.filter((year) => year.status === 'open');
  return open.find((year) => year.start_date.slice(0, 10) <= today && year.end_date.slice(0, 10) >= today)
    ?? open.sort((a, b) => b.start_date.localeCompare(a.start_date))[0]
    ?? null;
}

/** Retail operators should not have to manage the accounting year selector. */
export async function getRetailFiscalYearAction(tenantId: string): Promise<ActionResult<FiscalYearAccounting | null>> {
  const selected = await getActiveFiscalYearAction(tenantId);
  if (selected.status === 'success' && selected.data?.status === 'open') return selected;

  const years = await listFiscalYearsAction(tenantId);
  if (years.status === 'error') return selected.status === 'error' ? selected : years;
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  return {
    status: 'success',
    data: selectRetailFiscalYear(years.data, today),
  };
}
