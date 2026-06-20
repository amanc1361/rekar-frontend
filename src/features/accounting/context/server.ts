import 'server-only';
import type { FiscalYearAccounting } from '@/types/api';
import {
  listFiscalYearsAction,
  getActiveFiscalYearAction,
} from '@/features/accounting/actions';
import {
  readSelectedFiscalYearId,
  writeSelectedFiscalYearId,
} from './cookie';

/**
 * Returns selected fiscal year + all fiscal years for the tenant.
 * Picks from cookie when valid; otherwise falls back to active FY and persists it.
 */
export async function resolveFiscalYearContext(tenantId: string): Promise<{
  selected: FiscalYearAccounting | null;
  all: FiscalYearAccounting[];
}> {
  const [listResult, activeResult, cookieId] = await Promise.all([
    listFiscalYearsAction(tenantId),
    getActiveFiscalYearAction(tenantId),
    readSelectedFiscalYearId(tenantId),
  ]);

  const all = listResult.status === 'success' ? listResult.data : [];
  const active = activeResult.status === 'success' ? activeResult.data : null;

  let selected: FiscalYearAccounting | null = null;
  if (cookieId) {
    selected = all.find((fy) => fy.id === cookieId) ?? null;
  }
  if (!selected) {
    selected = active;
    if (selected) {
      // Persist so next request reads from cookie
      await writeSelectedFiscalYearId(tenantId, selected.id);
    }
  }

  return { selected, all };
}

/** Server-only convenience helper — returns just the selected FY (or null). */
export async function getSelectedFiscalYear(tenantId: string): Promise<FiscalYearAccounting | null> {
  const ctx = await resolveFiscalYearContext(tenantId);
  return ctx.selected;
}
