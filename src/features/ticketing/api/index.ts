// ── API ماژول تیکتینگ ────────────────────────────────────────────
// توابع خالص روی apiFetch؛ خطا را throw می‌کنند و actions آن را به
// پیام فارسی تبدیل می‌کند. مسیرها در بک‌اند زیر /support ثبت شده‌اند.

import { apiFetch, apiFetchWithMeta } from '@/lib/api';
import type {
  Ticket, TicketThread, TicketMessage, TicketListQuery, TicketListResult,
  CreateTicketInput, UpdateTicketInput, TicketStatus,
  TicketDepartment, TicketDepartmentMember, TicketCategory, TicketSLAPolicy,
  TicketStats, TicketAgentStat, DepartmentInput, CategoryInput, SLAInput,
  TicketAttachment,
} from '../types';

type Q = Record<string, string | number | undefined>;

function toQuery(q?: TicketListQuery): Q {
  if (!q) return {};
  return {
    scope: q.scope,
    ticket_type: q.ticket_type,
    status: q.status,
    priority: q.priority,
    category_id: q.category_id,
    department_id: q.department_id,
    assignee_id: q.assignee_id,
    search: q.search,
    overdue: q.overdue ? 'true' : undefined,
    unassigned: q.unassigned ? 'true' : undefined,
    mine: q.mine ? 'true' : undefined,
    from: q.from,
    to: q.to,
    page: q.page,
    per_page: q.per_page,
  };
}

// ── تیکت‌ها ──────────────────────────────────────────────────────

export async function listTicketsApi(accessToken: string, tenantId: string, q?: TicketListQuery): Promise<TicketListResult> {
  const { data, meta } = await apiFetchWithMeta<Ticket[]>('/support/tickets', { accessToken, tenantId, query: toQuery(q) });
  return {
    data: data ?? [],
    meta: meta ?? { page: q?.page ?? 1, per_page: q?.per_page ?? 20, total: data?.length ?? 0 },
  };
}

export function createTicketApi(accessToken: string, tenantId: string, input: CreateTicketInput) {
  return apiFetch<Ticket>('/support/tickets', { accessToken, tenantId, method: 'POST', body: input });
}

export function getThreadApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<TicketThread>(`/support/tickets/${id}/thread`, { accessToken, tenantId });
}

export function updateTicketApi(accessToken: string, tenantId: string, id: string, input: UpdateTicketInput) {
  return apiFetch<Ticket>(`/support/tickets/${id}`, { accessToken, tenantId, method: 'PUT', body: input });
}

export function deleteTicketApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<void>(`/support/tickets/${id}`, { accessToken, tenantId, method: 'DELETE' });
}

export function replyTicketApi(accessToken: string, tenantId: string, id: string, body: string, isInternal: boolean) {
  return apiFetch<TicketMessage>(`/support/tickets/${id}/reply`, {
    accessToken, tenantId, method: 'POST', body: { body, is_internal: isInternal },
  });
}

export function changeTicketStatusApi(accessToken: string, tenantId: string, id: string, status: TicketStatus, note = '') {
  return apiFetch<Ticket>(`/support/tickets/${id}/status`, {
    accessToken, tenantId, method: 'POST', body: { status, note },
  });
}

export function assignTicketApi(
  accessToken: string, tenantId: string, id: string,
  input: { assignee_id?: string | null; department_id?: string | null; note?: string },
) {
  return apiFetch<Ticket>(`/support/tickets/${id}/assign`, { accessToken, tenantId, method: 'POST', body: input });
}

export function addParticipantApi(accessToken: string, tenantId: string, id: string, userId: string) {
  return apiFetch<{ added: boolean }>(`/support/tickets/${id}/participants`, {
    accessToken, tenantId, method: 'POST', body: { user_id: userId },
  });
}

export function removeParticipantApi(accessToken: string, tenantId: string, id: string, userId: string) {
  return apiFetch<void>(`/support/tickets/${id}/participants/${userId}`, { accessToken, tenantId, method: 'DELETE' });
}

export function rateTicketApi(accessToken: string, tenantId: string, id: string, rating: number, comment: string) {
  return apiFetch<Ticket>(`/support/tickets/${id}/rate`, {
    accessToken, tenantId, method: 'POST', body: { rating, comment },
  });
}

export function myOpenCountApi(accessToken: string, tenantId: string) {
  return apiFetch<{ count: number }>('/support/tickets/my-open-count', { accessToken, tenantId });
}

// ── پیوست‌ها ─────────────────────────────────────────────────────
// آپلود از مرورگر مستقیم انجام می‌شود (multipart از Server Action عبور نمی‌کند)
// — همان الگوی پیوست ردیف‌های فاکتور فروش.

export async function uploadTicketAttachmentApi(
  accessToken: string, tenantId: string, ticketId: string, file: File,
): Promise<TicketAttachment> {
  const form = new FormData();
  form.append('file', file);
  const API_URL = process.env.NEXT_PUBLIC_API_LOCAL_URL ?? '/api/v1';
  const res = await fetch(`${API_URL}/support/tickets/${ticketId}/attachments`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'X-Tenant-ID': tenantId },
    body: form,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error?.message ?? json?.message ?? `HTTP ${res.status}`);
  }
  return (json?.data ?? json) as TicketAttachment;
}

export function deleteTicketAttachmentApi(accessToken: string, tenantId: string, attachmentId: string) {
  return apiFetch<void>(`/support/attachments/${attachmentId}`, { accessToken, tenantId, method: 'DELETE' });
}

// ── گزارش ────────────────────────────────────────────────────────

export function ticketStatsApi(accessToken: string, tenantId: string, from?: string, to?: string) {
  return apiFetch<TicketStats>('/support/reports/stats', { accessToken, tenantId, query: { from, to } });
}

export function ticketAgentStatsApi(accessToken: string, tenantId: string, from?: string, to?: string) {
  return apiFetch<TicketAgentStat[]>('/support/reports/agents', { accessToken, tenantId, query: { from, to } });
}

// ── تنظیمات ──────────────────────────────────────────────────────

export function listDepartmentsApi(accessToken: string, tenantId: string, all = false) {
  return apiFetch<TicketDepartment[]>('/support/departments', {
    accessToken, tenantId, query: { all: all ? 'true' : undefined },
  });
}
export function createDepartmentApi(accessToken: string, tenantId: string, input: DepartmentInput) {
  return apiFetch<TicketDepartment>('/support/departments', { accessToken, tenantId, method: 'POST', body: input });
}
export function updateDepartmentApi(accessToken: string, tenantId: string, id: string, input: DepartmentInput) {
  return apiFetch<TicketDepartment>(`/support/departments/${id}`, { accessToken, tenantId, method: 'PUT', body: input });
}
export function deleteDepartmentApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<void>(`/support/departments/${id}`, { accessToken, tenantId, method: 'DELETE' });
}
export function listDepartmentMembersApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<TicketDepartmentMember[]>(`/support/departments/${id}/members`, { accessToken, tenantId });
}
export function addDepartmentMemberApi(accessToken: string, tenantId: string, id: string, userId: string) {
  return apiFetch<{ added: boolean }>(`/support/departments/${id}/members`, {
    accessToken, tenantId, method: 'POST', body: { user_id: userId },
  });
}
export function removeDepartmentMemberApi(accessToken: string, tenantId: string, id: string, userId: string) {
  return apiFetch<void>(`/support/departments/${id}/members/${userId}`, { accessToken, tenantId, method: 'DELETE' });
}

export function listCategoriesApi(accessToken: string, tenantId: string, all = false) {
  return apiFetch<TicketCategory[]>('/support/categories', {
    accessToken, tenantId, query: { all: all ? 'true' : undefined },
  });
}
export function createCategoryApi(accessToken: string, tenantId: string, input: CategoryInput) {
  return apiFetch<TicketCategory>('/support/categories', { accessToken, tenantId, method: 'POST', body: input });
}
export function updateCategoryApi(accessToken: string, tenantId: string, id: string, input: CategoryInput) {
  return apiFetch<TicketCategory>(`/support/categories/${id}`, { accessToken, tenantId, method: 'PUT', body: input });
}
export function deleteCategoryApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<void>(`/support/categories/${id}`, { accessToken, tenantId, method: 'DELETE' });
}

export function listSLAApi(accessToken: string, tenantId: string) {
  return apiFetch<TicketSLAPolicy[]>('/support/sla-policies', { accessToken, tenantId });
}
export function createSLAApi(accessToken: string, tenantId: string, input: SLAInput) {
  return apiFetch<TicketSLAPolicy>('/support/sla-policies', { accessToken, tenantId, method: 'POST', body: input });
}
export function updateSLAApi(accessToken: string, tenantId: string, id: string, input: SLAInput) {
  return apiFetch<TicketSLAPolicy>(`/support/sla-policies/${id}`, { accessToken, tenantId, method: 'PUT', body: input });
}
export function deleteSLAApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<void>(`/support/sla-policies/${id}`, { accessToken, tenantId, method: 'DELETE' });
}

// ── صف پشتیبانی سامانه (پنل ادمین) ───────────────────────────────

export async function adminListSupportTicketsApi(accessToken: string, q?: TicketListQuery): Promise<TicketListResult> {
  const { data, meta } = await apiFetchWithMeta<Ticket[]>('/platform-admin/support/tickets', { accessToken, query: toQuery(q) });
  return {
    data: data ?? [],
    meta: meta ?? { page: q?.page ?? 1, per_page: q?.per_page ?? 20, total: data?.length ?? 0 },
  };
}

export function adminGetSupportThreadApi(accessToken: string, id: string) {
  return apiFetch<TicketThread>(`/platform-admin/support/tickets/${id}`, { accessToken });
}

export function adminReplySupportTicketApi(accessToken: string, id: string, body: string, isInternal: boolean) {
  return apiFetch<TicketMessage>(`/platform-admin/support/tickets/${id}/reply`, {
    accessToken, method: 'POST', body: { body, is_internal: isInternal },
  });
}

export function adminChangeSupportStatusApi(accessToken: string, id: string, status: TicketStatus, note = '') {
  return apiFetch<Ticket>(`/platform-admin/support/tickets/${id}/status`, {
    accessToken, method: 'POST', body: { status, note },
  });
}
