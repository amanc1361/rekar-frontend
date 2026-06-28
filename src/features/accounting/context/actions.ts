'use server';

import { revalidatePath } from 'next/cache';
import { writeSelectedFiscalYearId, clearSelectedFiscalYearId } from './cookie';

export async function selectFiscalYearAction(tenantId: string, fyId: string): Promise<void> {
  await writeSelectedFiscalYearId(tenantId, fyId);
  // 'layout' تا کل زیردرخت صفحات tenant (اسناد، گزارش‌ها و...) با سال جدید بازخوانی شود
  revalidatePath(`/tenants/${tenantId}`, 'layout');
}

export async function clearSelectedFiscalYearAction(tenantId: string): Promise<void> {
  await clearSelectedFiscalYearId(tenantId);
  revalidatePath(`/tenants/${tenantId}`, 'layout');
}
