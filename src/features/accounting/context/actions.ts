'use server';

import { revalidatePath } from 'next/cache';
import { writeSelectedFiscalYearId, clearSelectedFiscalYearId } from './cookie';

export async function selectFiscalYearAction(tenantId: string, fyId: string): Promise<void> {
  await writeSelectedFiscalYearId(tenantId, fyId);
  revalidatePath(`/tenants/${tenantId}`);
}

export async function clearSelectedFiscalYearAction(tenantId: string): Promise<void> {
  await clearSelectedFiscalYearId(tenantId);
  revalidatePath(`/tenants/${tenantId}`);
}
