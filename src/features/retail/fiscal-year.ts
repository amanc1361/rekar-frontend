import 'server-only';
import { getActiveFiscalYearAction, listFiscalYearsAction } from '@/features/accounting/actions';
import type { ActionResult } from '@/features/auth/types';
import type { FiscalYearAccounting } from '@/types/api';

/** Retail operators should not have to manage the accounting year selector. */
export async function getRetailFiscalYearAction(tenantId: string): Promise<ActionResult<FiscalYearAccounting | null>> {
  const selected = await getActiveFiscalYearAction(tenantId);
  if (selected.status === 'success' && selected.data?.status === 'open') return selected;

  const years = await listFiscalYearsAction(tenantId);
  if (years.status === 'error') return selected.status === 'error' ? selected : years;
  const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
  const open = years.data.filter((year) => year.status === 'open');
  return {
    status: 'success',
    data: open.find((year) => year.start_date <= today && year.end_date >= today) ?? open[0] ?? null,
  };
}
