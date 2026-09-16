'use server';

import type { LineAttachment } from '@/features/inventory/api';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import {
  createSalesDocApi, updateSalesDocApi, deleteSalesDocApi,
  confirmSalesDocApi, voidSalesDocApi, convertToInvoiceApi, duplicateSalesDocApi,
  getReturnableQuantitiesApi, listReturnsForInvoiceApi, createReturnFromInvoiceApi,
  type CreateSalesDocInput,
  type ReturnableQuantity, type CreateReturnRequest,
} from '../api';
import type { SalesDocument, SalesDocType, SalesDocStatus } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function listSalesDocsAction(
  tenantId: string,
  opts: {
    fiscal_year_id?: string;
    type?: SalesDocType;
    status?: SalesDocStatus;
    customer_id?: string;
    from_date?: string;
    to_date?: string;
    limit?: number;
    offset?: number;
    page?: number;
    per_page?: number;
  } = {}
): Promise<ActionResult<SalesDocument[]> & { meta?: { page: number; per_page: number; total: number } }> {
  try {
    const { data, meta } = await apiAuthedWithMeta<SalesDocument[]>('/sales/documents', {
      tenantId, query: opts as Record<string, string | number | undefined>,
    });
    return { status: 'success', data, meta };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getSalesDocAction(tenantId: string, id: string): Promise<ActionResult<SalesDocument>> {
  try {
    const data = await apiAuthed<SalesDocument>(`/sales/documents/${id}`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createSalesDocAction(tenantId: string, input: CreateSalesDocInput): Promise<ActionResult<SalesDocument>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createSalesDocApi({ accessToken, tenantId }, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateSalesDocAction(tenantId: string, id: string, input: CreateSalesDocInput): Promise<ActionResult<SalesDocument>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateSalesDocApi({ accessToken, tenantId }, id, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteSalesDocAction(tenantId: string, id: string): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await deleteSalesDocApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function confirmSalesDocAction(tenantId: string, id: string): Promise<ActionResult<SalesDocument>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await confirmSalesDocApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function voidSalesDocAction(tenantId: string, id: string, reason?: string): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await voidSalesDocApi({ accessToken, tenantId }, id, reason);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function convertToInvoiceAction(tenantId: string, id: string, warehouseId?: string | null): Promise<ActionResult<SalesDocument>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await convertToInvoiceApi({ accessToken, tenantId }, id, warehouseId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function duplicateSalesDocAction(tenantId: string, id: string): Promise<ActionResult<SalesDocument>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await duplicateSalesDocApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Phase 2: Returns Workflow ──────────────────────────────────

export async function getReturnableQuantitiesAction(
  tenantId: string, invoiceId: string,
): Promise<ActionResult<ReturnableQuantity[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await getReturnableQuantitiesApi({ accessToken, tenantId }, invoiceId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listReturnsForInvoiceAction(
  tenantId: string, invoiceId: string,
): Promise<ActionResult<SalesDocument[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await listReturnsForInvoiceApi({ accessToken, tenantId }, invoiceId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createReturnFromInvoiceAction(
  tenantId: string, invoiceId: string, req: CreateReturnRequest,
): Promise<ActionResult<SalesDocument>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createReturnFromInvoiceApi({ accessToken, tenantId }, invoiceId, req);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listAttachmentsAction(tenantId: string, documentId: string): Promise<ActionResult<LineAttachment[]>> {
  try {
    const data = await apiAuthed<LineAttachment[]>(`/sales/documents/${documentId}/attachments`, { tenantId });
    return { status: 'success', data };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}

export async function deleteAttachmentAction(tenantId: string, attachmentId: string): Promise<ActionResult<void>> {
  try {
    await apiAuthed(`/sales/attachments/${attachmentId}`, { tenantId, method: 'DELETE' });
    return { status: 'success', data: undefined as void };
  } catch (e) { return { status: 'error', message: getErrorMessage(e) }; }
}
