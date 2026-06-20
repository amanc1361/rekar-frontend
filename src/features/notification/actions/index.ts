'use server';

import { revalidatePath } from 'next/cache';
import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import {
  listNotificationsApi, unreadCountApi, markReadApi, markAllReadApi, deleteNotificationApi,
  listRulesApi, getRuleApi, createRuleApi, updateRuleApi, deleteRuleApi,
  runRuleApi, runAllRulesApi,
  type Notification, type NotifListFilters,
  type AlertRule, type CreateRuleRequest, type UpdateRuleRequest,
  type EngineRunResponse,
} from '../api';
import type { ActionResult } from '@/features/auth/types';

const revalidate = (tenantId: string) => {
  revalidatePath(`/tenants/${tenantId}/notifications`);
  revalidatePath(`/tenants/${tenantId}`, 'layout');
};

// ── Notifications ────────────────────────────────────────────────

export async function listNotificationsAction(
  tenantId: string, filters?: NotifListFilters,
): Promise<ActionResult<Notification[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listNotificationsApi({ accessToken, tenantId }, filters);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function unreadCountAction(
  tenantId: string,
): Promise<ActionResult<{ count: number }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await unreadCountApi({ accessToken, tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function markReadAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ marked: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await markReadApi({ accessToken, tenantId }, id);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function markAllReadAction(
  tenantId: string,
): Promise<ActionResult<{ marked: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await markAllReadApi({ accessToken, tenantId });
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteNotificationAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteNotificationApi({ accessToken, tenantId }, id);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Rules ────────────────────────────────────────────────────────

export async function listRulesAction(
  tenantId: string,
): Promise<ActionResult<AlertRule[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listRulesApi({ accessToken, tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getRuleAction(
  tenantId: string, id: string,
): Promise<ActionResult<AlertRule>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getRuleApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createRuleAction(
  tenantId: string, req: CreateRuleRequest,
): Promise<ActionResult<AlertRule>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createRuleApi({ accessToken, tenantId }, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateRuleAction(
  tenantId: string, id: string, req: UpdateRuleRequest,
): Promise<ActionResult<AlertRule>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateRuleApi({ accessToken, tenantId }, id, req);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteRuleAction(
  tenantId: string, id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await deleteRuleApi({ accessToken, tenantId }, id);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function runRuleAction(
  tenantId: string, id: string,
): Promise<ActionResult<EngineRunResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await runRuleApi({ accessToken, tenantId }, id);
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function runAllRulesAction(
  tenantId: string,
): Promise<ActionResult<EngineRunResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await runAllRulesApi({ accessToken, tenantId });
    revalidate(tenantId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
