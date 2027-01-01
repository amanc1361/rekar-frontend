'use server';

import { apiAuthed } from '@/lib/auth/session';
import { getErrorMessage } from '@/lib/api';
import type { ActionResult } from '@/features/auth/types';
import type { OrderStage, OrderStageInput, StageHistoryEntry, StageChangeResult } from '@/types/api';

type StageChangeInput = { stage_id: string | null; note?: string; send_sms?: boolean };

export async function listStagesAction(tenantId: string, all = false): Promise<ActionResult<OrderStage[]>> {
  try { return { status: 'success', data: await apiAuthed<OrderStage[]>('/storefront/stages', { tenantId, query: all ? { all: 'true' } : undefined }) }; }
  catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function replaceStagesAction(tenantId: string, stages: OrderStageInput[]): Promise<ActionResult<OrderStage[]>> {
  try { return { status: 'success', data: await apiAuthed<OrderStage[]>('/storefront/stages', { tenantId, method: 'PUT', body: { stages } }) }; }
  catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function stagePresetsAction(tenantId: string): Promise<ActionResult<Record<string, OrderStageInput[]>>> {
  try { return { status: 'success', data: await apiAuthed<Record<string, OrderStageInput[]>>('/storefront/stages/presets', { tenantId }) }; }
  catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function applyStagePresetAction(tenantId: string, key: string): Promise<ActionResult<OrderStage[]>> {
  try { return { status: 'success', data: await apiAuthed<OrderStage[]>(`/storefront/stages/presets/${key}`, { tenantId, method: 'POST', body: {} }) }; }
  catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function stageBoardAction(tenantId: string): Promise<ActionResult<OrderStage[]>> {
  try { return { status: 'success', data: await apiAuthed<OrderStage[]>('/storefront/stages/board', { tenantId }) }; }
  catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function changeOrderStageAction(tenantId: string, orderId: string, input: StageChangeInput): Promise<ActionResult<StageChangeResult>> {
  try { return { status: 'success', data: await apiAuthed<StageChangeResult>(`/storefront/orders/${orderId}/stage`, { tenantId, method: 'POST', body: input }) }; }
  catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function changeDocStageAction(tenantId: string, docId: string, input: StageChangeInput): Promise<ActionResult<StageChangeResult>> {
  void tenantId; void docId; void input;
  // سند فروش قدیمی فقط خواندنی است؛ هیچ نوشتنی به مسیر قدیمی /sales فرستاده
  // نمی‌شود. خواندن تاریخچه (docStageHistoryAction) برای اسناد تاریخی می‌ماند.
  return { status: 'error', message: 'سند فروش قدیمی فقط خواندنی است و تغییر مرحله برای آن غیرفعال شده است' };
}

export async function orderStageHistoryAction(tenantId: string, orderId: string): Promise<ActionResult<StageHistoryEntry[]>> {
  try { return { status: 'success', data: await apiAuthed<StageHistoryEntry[]>(`/storefront/orders/${orderId}/stage-history`, { tenantId }) }; }
  catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function docStageHistoryAction(tenantId: string, docId: string): Promise<ActionResult<StageHistoryEntry[]>> {
  try { return { status: 'success', data: await apiAuthed<StageHistoryEntry[]>(`/sales/documents/${docId}/stage-history`, { tenantId }) }; }
  catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}
