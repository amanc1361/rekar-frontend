/**
 * Storefront API — admin endpoints for managing online storefront
 * Backend: /api/v1/storefront/...
 */
import { apiFetch } from '@/lib/api';
import type {
  StorefrontSettings,
  UpdateStorefrontSettingsInput,
  CustomerOrderListItem,
  CustomerOrderDetail,
  CustomerOrderListFilter,
  CustomerOrderStatus,
} from '@/types/api';

type AuthArgs = { accessToken: string; tenantId: string };

// ── Settings ─────────────────────────────────────────────────────

export async function getStorefrontSettingsApi(
  args: AuthArgs,
): Promise<StorefrontSettings> {
  return apiFetch<StorefrontSettings>('/storefront/settings', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function updateStorefrontSettingsApi(
  args: AuthArgs,
  input: UpdateStorefrontSettingsInput,
): Promise<StorefrontSettings> {
  return apiFetch<StorefrontSettings>('/storefront/settings', {
    method: 'PUT',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

// ── Orders ───────────────────────────────────────────────────────

export async function listStorefrontOrdersApi(
  args: AuthArgs,
  filter: CustomerOrderListFilter = {},
): Promise<CustomerOrderListItem[]> {
  return apiFetch<CustomerOrderListItem[]>('/storefront/orders', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    query: {
      status: filter.status,
      phone: filter.phone,
      limit: filter.limit ? String(filter.limit) : undefined,
      offset: filter.offset ? String(filter.offset) : undefined,
    },
  });
}

export async function getStorefrontOrderApi(
  args: AuthArgs,
  orderId: string,
): Promise<CustomerOrderDetail> {
  return apiFetch<CustomerOrderDetail>(`/storefront/orders/${orderId}`, {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function updateOrderStatusApi(
  args: AuthArgs,
  orderId: string,
  status: CustomerOrderStatus,
  reason?: string,
  tracking?: { code?: string; carrier?: string },
): Promise<{ status: string }> {
  return apiFetch<{ status: string }>(`/storefront/orders/${orderId}/status`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: {
      status,
      reason: reason || '',
      tracking_code: tracking?.code || '',
      tracking_carrier: tracking?.carrier || '',
    },
  });
}

// ── Payment Gateways ────────────────────────────────────────────

export async function listPaymentGatewaysApi(
  args: AuthArgs,
): Promise<import('@/types/api').PaymentGatewayResponse[]> {
  return apiFetch('/storefront/payment-gateways', {
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function upsertPaymentGatewayApi(
  args: AuthArgs,
  input: import('@/types/api').UpsertPaymentGatewayRequest,
): Promise<import('@/types/api').PaymentGatewayResponse> {
  return apiFetch('/storefront/payment-gateways', {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
    body: input,
  });
}

export async function deletePaymentGatewayApi(
  args: AuthArgs,
  id: string,
): Promise<{ deleted: boolean }> {
  return apiFetch(`/storefront/payment-gateways/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}

export async function setDefaultPaymentGatewayApi(
  args: AuthArgs,
  id: string,
): Promise<import('@/types/api').PaymentGatewayResponse> {
  return apiFetch(`/storefront/payment-gateways/${id}/default`, {
    method: 'POST',
    accessToken: args.accessToken,
    tenantId: args.tenantId,
  });
}
