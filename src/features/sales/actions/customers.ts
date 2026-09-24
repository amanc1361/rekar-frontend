'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import {
  createCustomerApi, updateCustomerApi, deleteCustomerApi, customerBalanceApi,
  type CreateCustomerInput, type UpdateCustomerInput,
} from '../api';
import type { Customer, CustomerBalance } from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function listCustomersAction(
  tenantId: string,
  opts: { active?: boolean; type?: string; search?: string; page?: number; perPage?: number } = {}
): Promise<ActionResult<Customer[]> & { meta?: { page: number; per_page: number; total: number } }> {
  try {
    const { data, meta } = await apiAuthedWithMeta<Customer[]>('/sales/customers', {
      tenantId,
      query: {
        active: opts.active ? 'true' : undefined,
        type: opts.type, search: opts.search,
        page: opts.page, per_page: opts.perPage,
      },
    });
    return { status: 'success', data, meta };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function searchCustomersAction(tenantId: string, q: string): Promise<ActionResult<Customer[]>> {
  try {
    const data = await apiAuthed<Customer[]>('/sales/customers/search', { tenantId, query: { q } });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** کد پیشنهادی مشتری بعدی — فرم «مشتری جدید» آن را از قبل پر می‌کند */
export async function nextCustomerCodeAction(tenantId: string): Promise<ActionResult<{ code: string }>> {
  try {
    const data = await apiAuthed<{ code: string }>('/sales/customers/next-code', { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getCustomerAction(tenantId: string, id: string): Promise<ActionResult<Customer>> {
  try {
    const data = await apiAuthed<Customer>(`/sales/customers/${id}`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createCustomerAction(tenantId: string, input: CreateCustomerInput): Promise<ActionResult<Customer>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await createCustomerApi({ accessToken, tenantId }, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateCustomerAction(tenantId: string, id: string, input: UpdateCustomerInput): Promise<ActionResult<Customer>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    const data = await updateCustomerApi({ accessToken, tenantId }, id, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteCustomerAction(tenantId: string, id: string): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await deleteCustomerApi({ accessToken, tenantId }, id);
    return { status: 'success', data: undefined };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getCustomerBalanceAction(tenantId: string, id: string): Promise<ActionResult<CustomerBalance>> {
  try {
    const data = await apiAuthed<CustomerBalance>(`/sales/customers/${id}/balance`, { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export type OutstandingInvoice = {
  id: string;
  document_number: number;
  document_date: string;
  total_amount: string;
  paid_amount: string;
  remaining: string;
};

export async function listOutstandingInvoicesAction(
  tenantId: string,
  customerId: string,
): Promise<ActionResult<OutstandingInvoice[]>> {
  try {
    const data = await apiAuthed<OutstandingInvoice[]>(
      `/sales/customers/${customerId}/outstanding-invoices`,
      { tenantId },
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export type CreditCheck = {
  credit_limit: string;
  current_balance: string;
  new_invoice_total: string;
  projected_balance: string;
  has_limit: boolean;
  exceeded: boolean;
  available_credit: string;
};

export async function checkCreditLimitAction(
  tenantId: string, customerId: string, amount: string
): Promise<ActionResult<CreditCheck>> {
  try {
    const data = await apiAuthed<CreditCheck>(`/sales/customers/${customerId}/credit-check`, {
      tenantId, query: { amount },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function customerStatementAction(
  tenantId: string, customerId: string,
  from?: string, to?: string
): Promise<ActionResult<import('@/types/api').CustomerStatement>> {
  try {
    const data = await apiAuthed<import('@/types/api').CustomerStatement>(
      `/sales/customers/${customerId}/statement`,
      { tenantId, query: { from, to } }
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
