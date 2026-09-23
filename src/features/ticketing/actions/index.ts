'use server';

// ── Server Actions ماژول تیکتینگ ─────────────────────────────────
// هیچ‌وقت throw نمی‌کنند؛ همیشه { status, data | message } برمی‌گردانند.

import { revalidatePath } from 'next/cache';
import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import { getAdminToken } from '@/features/platform-admin/actions';
import type {
  Ticket, TicketThread, TicketMessage, TicketListQuery, TicketListResult,
  CreateTicketInput, UpdateTicketInput, TicketStatus,
  TicketDepartment, TicketDepartmentMember, TicketCategory, TicketSLAPolicy,
  TicketStats, TicketAgentStat, DepartmentInput, CategoryInput, SLAInput,
} from '../types';
import {
  listTicketsApi, createTicketApi, getThreadApi, updateTicketApi, deleteTicketApi,
  replyTicketApi, changeTicketStatusApi, assignTicketApi, addParticipantApi,
  removeParticipantApi, rateTicketApi, myOpenCountApi, deleteTicketAttachmentApi,
  ticketStatsApi, ticketAgentStatsApi,
  listDepartmentsApi, createDepartmentApi, updateDepartmentApi, deleteDepartmentApi,
  listDepartmentMembersApi, addDepartmentMemberApi, removeDepartmentMemberApi,
  listCategoriesApi, createCategoryApi, updateCategoryApi, deleteCategoryApi,
  listSLAApi, createSLAApi, updateSLAApi, deleteSLAApi,
  adminListSupportTicketsApi, adminGetSupportThreadApi,
  adminReplySupportTicketApi, adminChangeSupportStatusApi,
} from '../api';

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };

async function withAuth<T>(fn: (token: string) => Promise<T>): Promise<R<T>> {
  const token = await getAccessToken();
  if (!token) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    return { status: 'success', data: await fn(token) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

async function withAdmin<T>(fn: (token: string) => Promise<T>): Promise<R<T>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await fn(token) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

const ticketsPath = (tenantId: string) => `/tenants/${tenantId}/ticketing`;

// ── تیکت‌ها ──────────────────────────────────────────────────────

export async function listTicketsAction(tenantId: string, q?: TicketListQuery): Promise<R<TicketListResult>> {
  return withAuth((t) => listTicketsApi(t, tenantId, q));
}

export async function createTicketAction(tenantId: string, input: CreateTicketInput): Promise<R<Ticket>> {
  const r = await withAuth((t) => createTicketApi(t, tenantId, input));
  if (r.status === 'success') revalidatePath(ticketsPath(tenantId), 'layout');
  return r;
}

export async function getThreadAction(tenantId: string, id: string): Promise<R<TicketThread>> {
  return withAuth((t) => getThreadApi(t, tenantId, id));
}

export async function updateTicketAction(tenantId: string, id: string, input: UpdateTicketInput): Promise<R<Ticket>> {
  return withAuth((t) => updateTicketApi(t, tenantId, id, input));
}

export async function deleteTicketAction(tenantId: string, id: string): Promise<R<void>> {
  const r = await withAuth((t) => deleteTicketApi(t, tenantId, id));
  if (r.status === 'success') revalidatePath(ticketsPath(tenantId), 'layout');
  return r;
}

export async function replyTicketAction(tenantId: string, id: string, body: string, isInternal = false): Promise<R<TicketMessage>> {
  return withAuth((t) => replyTicketApi(t, tenantId, id, body, isInternal));
}

export async function changeTicketStatusAction(tenantId: string, id: string, status: TicketStatus, note = ''): Promise<R<Ticket>> {
  return withAuth((t) => changeTicketStatusApi(t, tenantId, id, status, note));
}

export async function assignTicketAction(
  tenantId: string, id: string,
  input: { assignee_id?: string | null; department_id?: string | null; note?: string },
): Promise<R<Ticket>> {
  return withAuth((t) => assignTicketApi(t, tenantId, id, input));
}

export async function addParticipantAction(tenantId: string, id: string, userId: string): Promise<R<{ added: boolean }>> {
  return withAuth((t) => addParticipantApi(t, tenantId, id, userId));
}

export async function removeParticipantAction(tenantId: string, id: string, userId: string): Promise<R<void>> {
  return withAuth((t) => removeParticipantApi(t, tenantId, id, userId));
}

export async function rateTicketAction(tenantId: string, id: string, rating: number, comment = ''): Promise<R<Ticket>> {
  return withAuth((t) => rateTicketApi(t, tenantId, id, rating, comment));
}

export async function myOpenTicketCountAction(tenantId: string): Promise<R<{ count: number }>> {
  return withAuth((t) => myOpenCountApi(t, tenantId));
}

/** توکن را به مرورگر می‌دهد تا فایل را مستقیم (multipart) آپلود کند. */
export async function getTicketUploadTokenAction(): Promise<R<{ accessToken: string }>> {
  const token = await getAccessToken();
  if (!token) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  return { status: 'success', data: { accessToken: token } };
}

export async function deleteTicketAttachmentAction(tenantId: string, attachmentId: string): Promise<R<void>> {
  return withAuth((t) => deleteTicketAttachmentApi(t, tenantId, attachmentId));
}

// ── گزارش ────────────────────────────────────────────────────────

export async function ticketStatsAction(tenantId: string, from?: string, to?: string): Promise<R<TicketStats>> {
  return withAuth((t) => ticketStatsApi(t, tenantId, from, to));
}

export async function ticketAgentStatsAction(tenantId: string, from?: string, to?: string): Promise<R<TicketAgentStat[]>> {
  return withAuth((t) => ticketAgentStatsApi(t, tenantId, from, to));
}

// ── تنظیمات ──────────────────────────────────────────────────────

export async function listDepartmentsAction(tenantId: string, all = false): Promise<R<TicketDepartment[]>> {
  return withAuth((t) => listDepartmentsApi(t, tenantId, all));
}
export async function createDepartmentAction(tenantId: string, input: DepartmentInput): Promise<R<TicketDepartment>> {
  return withAuth((t) => createDepartmentApi(t, tenantId, input));
}
export async function updateDepartmentAction(tenantId: string, id: string, input: DepartmentInput): Promise<R<TicketDepartment>> {
  return withAuth((t) => updateDepartmentApi(t, tenantId, id, input));
}
export async function deleteDepartmentAction(tenantId: string, id: string): Promise<R<void>> {
  return withAuth((t) => deleteDepartmentApi(t, tenantId, id));
}
export async function listDepartmentMembersAction(tenantId: string, id: string): Promise<R<TicketDepartmentMember[]>> {
  return withAuth((t) => listDepartmentMembersApi(t, tenantId, id));
}
export async function addDepartmentMemberAction(tenantId: string, id: string, userId: string): Promise<R<{ added: boolean }>> {
  return withAuth((t) => addDepartmentMemberApi(t, tenantId, id, userId));
}
export async function removeDepartmentMemberAction(tenantId: string, id: string, userId: string): Promise<R<void>> {
  return withAuth((t) => removeDepartmentMemberApi(t, tenantId, id, userId));
}

export async function listTicketCategoriesAction(tenantId: string, all = false): Promise<R<TicketCategory[]>> {
  return withAuth((t) => listCategoriesApi(t, tenantId, all));
}
export async function createTicketCategoryAction(tenantId: string, input: CategoryInput): Promise<R<TicketCategory>> {
  return withAuth((t) => createCategoryApi(t, tenantId, input));
}
export async function updateTicketCategoryAction(tenantId: string, id: string, input: CategoryInput): Promise<R<TicketCategory>> {
  return withAuth((t) => updateCategoryApi(t, tenantId, id, input));
}
export async function deleteTicketCategoryAction(tenantId: string, id: string): Promise<R<void>> {
  return withAuth((t) => deleteCategoryApi(t, tenantId, id));
}

export async function listSLAAction(tenantId: string): Promise<R<TicketSLAPolicy[]>> {
  return withAuth((t) => listSLAApi(t, tenantId));
}
export async function createSLAAction(tenantId: string, input: SLAInput): Promise<R<TicketSLAPolicy>> {
  return withAuth((t) => createSLAApi(t, tenantId, input));
}
export async function updateSLAAction(tenantId: string, id: string, input: SLAInput): Promise<R<TicketSLAPolicy>> {
  return withAuth((t) => updateSLAApi(t, tenantId, id, input));
}
export async function deleteSLAAction(tenantId: string, id: string): Promise<R<void>> {
  return withAuth((t) => deleteSLAApi(t, tenantId, id));
}

// ── صف پشتیبانی سامانه (پنل ادمین) ───────────────────────────────

export async function adminListSupportTicketsAction(q?: TicketListQuery): Promise<R<TicketListResult>> {
  return withAdmin((t) => adminListSupportTicketsApi(t, q));
}

export async function adminGetSupportThreadAction(id: string): Promise<R<TicketThread>> {
  return withAdmin((t) => adminGetSupportThreadApi(t, id));
}

export async function adminReplySupportTicketAction(id: string, body: string, isInternal = false): Promise<R<TicketMessage>> {
  return withAdmin((t) => adminReplySupportTicketApi(t, id, body, isInternal));
}

export async function adminChangeSupportStatusAction(id: string, status: TicketStatus, note = ''): Promise<R<Ticket>> {
  return withAdmin((t) => adminChangeSupportStatusApi(t, id, status, note));
}
