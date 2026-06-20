'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiAuthed } from '@/lib/auth/session';
import { updateOrderStatusApi } from '../api';
import type {
  CustomerOrderListItem,
  CustomerOrderDetail,
  CustomerOrderListFilter,
  CustomerOrderStatus,
} from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function listStorefrontOrdersAction(
  tenantId: string,
  filter: CustomerOrderListFilter = {},
): Promise<ActionResult<CustomerOrderListItem[]>> {
  try {
    const query: Record<string, string> = {};
    if (filter.status) query.status = filter.status;
    if (filter.phone) query.phone = filter.phone;
    if (filter.limit) query.limit = String(filter.limit);
    if (filter.offset) query.offset = String(filter.offset);

    const data = await apiAuthed<CustomerOrderListItem[]>(
      '/storefront/orders',
      { tenantId, query },
    );
    return { status: 'success', data: data ?? [] };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getStorefrontOrderAction(
  tenantId: string,
  orderId: string,
): Promise<ActionResult<CustomerOrderDetail>> {
  try {
    const data = await apiAuthed<CustomerOrderDetail>(
      `/storefront/orders/${orderId}`,
      { tenantId },
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateOrderStatusAction(
  tenantId: string,
  orderId: string,
  status: CustomerOrderStatus,
  reason?: string,
  tracking?: { code?: string; carrier?: string },
): Promise<ActionResult<{ status: string }>> {
  const accessToken = await getAccessToken();
  if (!accessToken) {
    return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  }
  try {
    const data = await updateOrderStatusApi(
      { accessToken, tenantId },
      orderId,
      status,
      reason,
      tracking,
    );
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
