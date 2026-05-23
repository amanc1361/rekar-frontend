'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  createPaymentApi, voidPaymentApi,
  type CreatePaymentInput,
} from '../api';
import type { SalesPayment, PaymentMethod } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function listPaymentsAction(
  tenantId: string,
  opts: {
    fiscal_year_id?: string;
    customer_id?: string;
    sales_document_id?: string;
    method?: PaymentMethod;
    from_date?: string;
    to_date?: string;
  } = {}
): Promise<ActionResult<SalesPayment[]>> {
  try {
    const data = await apiAuthed<SalesPayment[]>('/sales/payments', {
      tenantId, query: opts as Record<string, string | undefined>,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getPaymentAction(tenantId: string, id: string): Promise<ActionResult<SalesPayment>> {
  try {
    const data = await apiAuthed<SalesPayment>(`/sales/payments/${id}`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createPaymentAction(tenantId: string, input: CreatePaymentInput): Promise<ActionResult<SalesPayment>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createPaymentApi({ accessToken, tenantId }, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function voidPaymentAction(tenantId: string, id: string, reason?: string): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await voidPaymentApi({ accessToken, tenantId }, id, reason);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
