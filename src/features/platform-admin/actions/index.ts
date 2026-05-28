'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  adminLoginApi, adminMeApi, adminDashboardApi, adminListUsersApi,
  adminListSubscriptionsApi, adminListContactsApi, adminUpdateContactStatusApi,
  adminDeleteContactApi, adminChangePasswordApi,
  adminListModulesApi, adminListPlansApi, adminGetPlanApi,
  adminCreatePlanApi, adminUpdatePlanApi, adminDeletePlanApi,
  adminSetUserActiveApi,
} from '../api';
import type {
  AdminUser, DashboardStats, AdminUserListItem,
  AdminSubscriptionItem, ContactMessage, ContactStatus, ListResult,
  AdminModule, PlanItem, PlanInput,
} from '../types';

const PA_COOKIE = 'pa_token';
const isProd = process.env.NODE_ENV === 'production';

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };

export async function getAdminToken(): Promise<string | null> {
  const c = await cookies();
  return c.get(PA_COOKIE)?.value ?? null;
}

export async function adminLoginAction(
  username: string,
  password: string
): Promise<R<AdminUser>> {
  try {
    const { token, admin } = await adminLoginApi(username, password);
    const c = await cookies();
    c.set(PA_COOKIE, token, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 12, // 12 ساعت
    });
    return { status: 'success', data: admin };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا در ورود' };
  }
}

export async function adminLogoutAction(): Promise<void> {
  const c = await cookies();
  c.delete(PA_COOKIE);
  redirect('/platform-admin/login');
}

export async function getAdminMeAction(): Promise<R<AdminUser>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminMeApi(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function getAdminDashboardAction(): Promise<R<DashboardStats>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminDashboardApi(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function listAdminUsersAction(q?: string, page = 1): Promise<R<ListResult<AdminUserListItem>>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminListUsersApi(token, q, page) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function listAdminSubscriptionsAction(status?: string, page = 1): Promise<R<ListResult<AdminSubscriptionItem>>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminListSubscriptionsApi(token, status, page) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function listAdminContactsAction(status?: string, page = 1): Promise<R<ListResult<ContactMessage>>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminListContactsApi(token, status, page) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function updateContactStatusAction(
  id: string, status: ContactStatus, note?: string
): Promise<R<void>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    await adminUpdateContactStatusApi(token, id, status, note);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function deleteContactAction(id: string): Promise<R<void>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    await adminDeleteContactApi(token, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function adminChangePasswordAction(
  oldPassword: string, newPassword: string
): Promise<R<void>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    await adminChangePasswordApi(token, oldPassword, newPassword);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

// ── Modules & Plans ──────────────────────────────────────────────

export async function listAdminModulesAction(): Promise<R<AdminModule[]>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminListModulesApi(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function listAdminPlansAction(): Promise<R<PlanItem[]>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminListPlansApi(token) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function getAdminPlanAction(id: string): Promise<R<PlanItem>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminGetPlanApi(token, id) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function createAdminPlanAction(input: PlanInput): Promise<R<PlanItem>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminCreatePlanApi(token, input) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function updateAdminPlanAction(id: string, input: PlanInput): Promise<R<PlanItem>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminUpdatePlanApi(token, id, input) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

export async function deleteAdminPlanAction(id: string): Promise<R<{ deleted: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminDeletePlanApi(token, id) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}

// ── User activation ──────────────────────────────────────────────

export async function setUserActiveAction(id: string, isActive: boolean): Promise<R<{ is_active: boolean }>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    return { status: 'success', data: await adminSetUserActiveApi(token, id, isActive) };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا' };
  }
}
