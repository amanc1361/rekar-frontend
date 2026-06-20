'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';

export type StorefrontRegister = {
  id: string;
  name: string;
  code: string;
  cash_account_id?: string | null;
  card_account_id?: string | null;
  revenue_account_id?: string | null;
  vat_account_id?: string | null;
  cash_box_id?: string | null;
  bank_account_id?: string | null;
  is_active: boolean;
};

export type UpdateRegisterInput = {
  name?: string;
  cash_box_id?: string | null;
  bank_account_id?: string | null;
  revenue_account_id?: string | null;
  vat_account_id?: string | null;
  is_active?: boolean;
};

export async function listRegistersAction(
  tenantId: string,
): Promise<ActionResult<StorefrontRegister[]>> {
  try {
    const data = await apiAuthed<StorefrontRegister[]>(
      '/storefront/registers',
      { tenantId },
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateRegisterAction(
  tenantId: string,
  registerId: string,
  input: UpdateRegisterInput,
): Promise<ActionResult<StorefrontRegister>> {
  try {
    const data = await apiAuthed<StorefrontRegister>(
      `/storefront/registers/${registerId}`,
      { tenantId, method: 'PATCH', body: input },
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
