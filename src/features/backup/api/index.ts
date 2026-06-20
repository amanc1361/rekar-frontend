import { apiFetch } from '@/lib/api/client';
import type { TenantBackup, BackupSchedule, RestoreResult, BackupFormat } from '@/types/api';

type A = { accessToken: string; tenantId: string };

export const listBackupsApi = (a: A, page = 1, perPage = 20) =>
  apiFetch<{ data: TenantBackup[]; total: number; page: number; per_page: number }>(
    '/backup', { accessToken: a.accessToken, tenantId: a.tenantId,
      query: { page: String(page), per_page: String(perPage) } });

export const createBackupApi = (a: A, input: { format: BackupFormat; email_to?: string }) =>
  apiFetch<TenantBackup>('/backup', { method: 'POST',
    accessToken: a.accessToken, tenantId: a.tenantId, body: input });

export const getBackupApi = (a: A, id: string) =>
  apiFetch<TenantBackup>(`/backup/${id}`, { accessToken: a.accessToken, tenantId: a.tenantId });

export const deleteBackupApi = (a: A, id: string) =>
  apiFetch<void>(`/backup/${id}`, { method: 'DELETE',
    accessToken: a.accessToken, tenantId: a.tenantId });

export const sendBackupEmailApi = (a: A, id: string, emailTo: string) =>
  apiFetch<void>(`/backup/${id}/email`, { method: 'POST',
    accessToken: a.accessToken, tenantId: a.tenantId, body: { email_to: emailTo } });

export const restoreBackupApi = (a: A, id: string, newTenantName: string) =>
  apiFetch<RestoreResult>(`/backup/${id}/restore`, { method: 'POST',
    accessToken: a.accessToken, tenantId: a.tenantId, body: { new_tenant_name: newTenantName } });

export const getScheduleApi = (a: A) =>
  apiFetch<BackupSchedule>('/backup/schedule', { accessToken: a.accessToken, tenantId: a.tenantId });

export const saveScheduleApi = (a: A, input: {
  is_active: boolean; frequency: string; format: string;
  retention_count: number; email_to: string; run_hour: number;
}) =>
  apiFetch<BackupSchedule>('/backup/schedule', { method: 'PUT',
    accessToken: a.accessToken, tenantId: a.tenantId, body: input });
