'use server';

import { apiAuthed } from '@/lib/auth/session';
import { getErrorMessage } from '@/lib/api';

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };
async function run<T>(fn: () => Promise<T>): Promise<R<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export type ShopSettings = {
  enabled: boolean; display_name: string; warehouse_id: string | null; price_list_id: string | null; bank_account_id: string | null;
  cod_cash_account_id: string | null; order_expiry_minutes: number; cash_on_delivery: boolean; online_payment: boolean;
};
export type OrderLine = { variant_id: string; item_name: string; quantity: string; unit_price: string; line_total: string };
export type ShopOrder = {
  id: string; order_number: number; status: OrderStatus; party_id: string | null; customer_name: string; mobile: string; email: string;
  province: string; city: string; address: string; postal_code: string; note: string; shipping_name: string; shipping_cost: string;
  subtotal: string; total: string; payment_method: 'online' | 'cod'; paid_at: string | null; invoice_id: string | null; receipt_id: string | null;
  expires_at: string | null; created_at: string; lines: OrderLine[];
};
export type OrderStatus = 'pending_payment' | 'paid' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'expired';

export const shopSettingsAction = async (tenantId: string) => run(() => apiAuthed<ShopSettings>('/shop/settings', { tenantId }));
export const saveShopSettingsAction = async (tenantId: string, body: Pick<ShopSettings, 'warehouse_id' | 'price_list_id' | 'bank_account_id' | 'cod_cash_account_id' | 'order_expiry_minutes'>) =>
  run(() => apiAuthed<ShopSettings>('/shop/settings', { tenantId, method: 'PUT', body }));
export const shopOrdersAction = async (tenantId: string, status = '') => run(() => apiAuthed<ShopOrder[]>('/shop/orders', { tenantId, query: status ? { status } : {} }));
export const shopOrderAction = async (tenantId: string, id: string) => run(() => apiAuthed<ShopOrder>(`/shop/orders/${id}`, { tenantId }));
export const setOrderStatusAction = async (tenantId: string, id: string, status: OrderStatus) =>
  run(() => apiAuthed<ShopOrder>(`/shop/orders/${id}/status`, { tenantId, method: 'POST', body: { status } }));
export const markOrderPaidAction = async (tenantId: string, id: string, reference: string) =>
  run(() => apiAuthed<ShopOrder>(`/shop/orders/${id}/mark-paid`, { tenantId, method: 'POST', body: { reference } }));
