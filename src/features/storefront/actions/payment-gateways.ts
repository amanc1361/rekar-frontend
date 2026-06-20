'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import {
  upsertPaymentGatewayApi,
  deletePaymentGatewayApi,
  setDefaultPaymentGatewayApi,
} from '../api';
import type {
  PaymentGatewayResponse,
  UpsertPaymentGatewayRequest,
} from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function listPaymentGatewaysAction(
  tenantId: string,
): Promise<ActionResult<PaymentGatewayResponse[]>> {
  try {
    const data = await apiAuthed<PaymentGatewayResponse[]>(
      '/storefront/payment-gateways',
      { tenantId },
    );
    return { status: 'success', data: data ?? [] };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function upsertPaymentGatewayAction(
  tenantId: string,
  input: UpsertPaymentGatewayRequest,
): Promise<ActionResult<PaymentGatewayResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    const data = await upsertPaymentGatewayApi(
      { accessToken, tenantId },
      input,
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deletePaymentGatewayAction(
  tenantId: string,
  id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    const data = await deletePaymentGatewayApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function setDefaultPaymentGatewayAction(
  tenantId: string,
  id: string,
): Promise<ActionResult<PaymentGatewayResponse>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    const data = await setDefaultPaymentGatewayApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
