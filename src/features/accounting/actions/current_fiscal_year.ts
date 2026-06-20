'use server';

import { revalidatePath } from 'next/cache';
import { setSelectedFiscalYearId, getSelectedFiscalYearId } from '@/lib/auth/cookies';
import { getActiveFiscalYearAction, listFiscalYearsAction } from './fiscal_year';
import type { FiscalYearAccounting } from '@/types/api';

type ActionResult<T> =
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

export async function getCurrentFiscalYearAction(
  tenantId: string
): Promise<ActionResult<FiscalYearAccounting | null>> {
  const selectedId = await getSelectedFiscalYearId(tenantId);
  if (selectedId) {
    const all = await listFiscalYearsAction(tenantId);
    if (all.status === 'success') {
      const found = all.data.find((fy) => fy.id === selectedId);
      if (found) return { status: 'success', data: found };
      await setSelectedFiscalYearId(tenantId, null);
    }
  }
  return getActiveFiscalYearAction(tenantId);
}

export async function setCurrentFiscalYearAction(
  tenantId: string, fiscalYearId: string
): Promise<ActionResult<void>> {
  await setSelectedFiscalYearId(tenantId, fiscalYearId);
  revalidatePath(`/tenants/${tenantId}`);
  return { status: 'success', data: undefined };
}

export async function clearCurrentFiscalYearAction(tenantId: string): Promise<ActionResult<void>> {
  await setSelectedFiscalYearId(tenantId, null);
  revalidatePath(`/tenants/${tenantId}`);
  return { status: 'success', data: undefined };
}
