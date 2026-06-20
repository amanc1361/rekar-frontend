'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';

export type ShippingMethod = {
  id: string;
  name: string;
  description: string;
  cost_type: 'flat' | 'free' | 'threshold';
  base_cost: string;
  free_above: string | null;
  estimated_days: string;
  is_active: boolean;
  sort_order: number;
};

export type ShippingMethodInput = {
  name: string;
  description?: string;
  cost_type: 'flat' | 'free' | 'threshold';
  base_cost: string;
  free_above?: string | null;
  estimated_days?: string;
  is_active?: boolean;
  sort_order?: number;
};

export async function listShippingMethodsAction(
  tenantId: string,
): Promise<ActionResult<ShippingMethod[]>> {
  try {
    const data = await apiAuthed<ShippingMethod[]>('/storefront/shipping-methods', { tenantId });
    return { status: 'success', data: data ?? [] };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createShippingMethodAction(
  tenantId: string,
  input: ShippingMethodInput,
): Promise<ActionResult<ShippingMethod>> {
  try {
    const data = await apiAuthed<ShippingMethod>('/storefront/shipping-methods', {
      tenantId,
      method: 'POST',
      body: input,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateShippingMethodAction(
  tenantId: string,
  id: string,
  input: ShippingMethodInput,
): Promise<ActionResult<ShippingMethod>> {
  try {
    const data = await apiAuthed<ShippingMethod>(`/storefront/shipping-methods/${id}`, {
      tenantId,
      method: 'PUT',
      body: input,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteShippingMethodAction(
  tenantId: string,
  id: string,
): Promise<ActionResult<{ deleted: boolean }>> {
  try {
    const data = await apiAuthed<{ deleted: boolean }>(`/storefront/shipping-methods/${id}`, {
      tenantId,
      method: 'DELETE',
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
