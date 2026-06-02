'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  createDocumentApi, updateDocumentApi, deleteDocumentApi,
  confirmDocumentApi, voidDocumentApi,
  type CreateDocumentInput,
} from '../api';
import type { InventoryDocument, InvDocType, InvDocStatus } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function listDocumentsAction(
  tenantId: string,
  opts: {
    fiscal_year_id?: string;
    type?: InvDocType;
    status?: InvDocStatus;
    warehouse_id?: string;
    from_date?: string;
    to_date?: string;
  } = {}
): Promise<ActionResult<InventoryDocument[]>> {
  try {
    const data = await apiAuthed<InventoryDocument[]>('/inventory/documents', {
      tenantId, query: opts as Record<string, string | undefined>,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getDocumentAction(tenantId: string, id: string): Promise<ActionResult<InventoryDocument>> {
  try {
    const data = await apiAuthed<InventoryDocument>(`/inventory/documents/${id}`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createDocumentAction(tenantId: string, input: CreateDocumentInput): Promise<ActionResult<InventoryDocument>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createDocumentApi({ accessToken, tenantId }, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateDocumentAction(tenantId: string, id: string, input: CreateDocumentInput): Promise<ActionResult<InventoryDocument>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateDocumentApi({ accessToken, tenantId }, id, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteDocumentAction(tenantId: string, id: string): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await deleteDocumentApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function confirmDocumentAction(tenantId: string, id: string): Promise<ActionResult<InventoryDocument>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await confirmDocumentApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function voidDocumentAction(tenantId: string, id: string, reason?: string): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await voidDocumentApi({ accessToken, tenantId }, id, reason);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
