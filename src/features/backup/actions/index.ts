'use server';

import { revalidatePath } from 'next/cache';
import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import {
  listBackupsApi, createBackupApi, getBackupApi, deleteBackupApi,
  sendBackupEmailApi, restoreBackupApi, getScheduleApi, saveScheduleApi,
} from '../api';
import type { TenantBackup, BackupSchedule, RestoreResult, BackupFormat } from '@/types/api';

type AR<T> = { status: 'success'; data: T } | { status: 'error'; message: string };

async function getToken(): Promise<string | null> {
  return getAccessToken();
}

export async function listBackupsAction(
  tenantId: string, page = 1, perPage = 20
): Promise<AR<{ data: TenantBackup[]; total: number; page: number; per_page: number }>> {
  const token = await getToken();
  if (!token) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    return { status: 'success', data: await listBackupsApi({ accessToken: token, tenantId }, page, perPage) };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function createBackupAction(
  tenantId: string, format: BackupFormat, emailTo = ''
): Promise<AR<TenantBackup>> {
  const token = await getToken();
  if (!token) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createBackupApi(
      { accessToken: token, tenantId },
      { format, email_to: emailTo || undefined }
    );
    revalidatePath(`/tenants/${tenantId}/settings/backup`);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function getBackupAction(tenantId: string, id: string): Promise<AR<TenantBackup>> {
  const token = await getToken();
  if (!token) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    return { status: 'success', data: await getBackupApi({ accessToken: token, tenantId }, id) };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function deleteBackupAction(tenantId: string, id: string): Promise<AR<void>> {
  const token = await getToken();
  if (!token) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await deleteBackupApi({ accessToken: token, tenantId }, id);
    revalidatePath(`/tenants/${tenantId}/settings/backup`);
    return { status: 'success', data: undefined };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function sendEmailAction(
  tenantId: string, id: string, emailTo: string
): Promise<AR<void>> {
  const token = await getToken();
  if (!token) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await sendBackupEmailApi({ accessToken: token, tenantId }, id, emailTo);
    return { status: 'success', data: undefined };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function restoreBackupAction(
  tenantId: string, id: string, newTenantName: string
): Promise<AR<RestoreResult>> {
  const token = await getToken();
  if (!token) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    return { status: 'success', data: await restoreBackupApi({ accessToken: token, tenantId }, id, newTenantName) };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function getScheduleAction(tenantId: string): Promise<AR<BackupSchedule>> {
  const token = await getToken();
  if (!token) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    return { status: 'success', data: await getScheduleApi({ accessToken: token, tenantId }) };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function saveScheduleAction(
  tenantId: string,
  input: { is_active: boolean; frequency: string; format: string;
           retention_count: number; email_to: string; run_hour: number; }
): Promise<AR<BackupSchedule>> {
  const token = await getToken();
  if (!token) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await saveScheduleApi({ accessToken: token, tenantId }, input);
    revalidatePath(`/tenants/${tenantId}/settings/backup`);
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}
