import { apiFetch } from '@/lib/api';

type AuthArgs = { accessToken: string; tenantId: string };

// ════════════════════════════════════════════════════════════════
// Price Lists
// ════════════════════════════════════════════════════════════════

export type PricingMethod = 'absolute' | 'formula';

export type PriceList = {
  id: string;
  name: string;
  code: string;
  description: string;
  default_pricing_method: PricingMethod;
  currency_code: string;
  fallback_to_product_price: boolean;
  is_active: boolean;
  is_default: boolean;
  valid_from: string;
  valid_to: string;
  item_count: number;
  created_at: string;
};

export type CreatePriceListRequest = {
  name: string;
  code?: string;
  description?: string;
  default_pricing_method: PricingMethod;
  currency_code?: string;
  fallback_to_product_price: boolean;
  is_active: boolean;
  is_default: boolean;
  valid_from?: string;
  valid_to?: string;
};

export type PriceListItem = {
  id: string;
  price_list_id: string;
  product_id: string;
  product_code: string;
  product_name: string;
  base_price: string;  // ممکن است "0" باشد چون products قیمت پایه ندارد
  pricing_method: PricingMethod;
  absolute_price: string | null;
  formula_multiplier: string | null;
  formula_offset: string | null;
  min_quantity: string;
  notes: string;
  created_at: string;
};

export type UpsertItemRequest = {
  product_id: string;
  pricing_method: PricingMethod;
  absolute_price?: string | null;
  formula_multiplier?: string | null;
  formula_offset?: string | null;
  min_quantity?: string;
  notes?: string;
};

export type ResolvePriceRequest = {
  price_list_id?: string | null;
  product_id: string;
  base_price: string;  // قیمت پایه که caller پاس می‌دهد
  quantity?: string;
};

export type ResolvePriceResponse = {
  base_price: string;
  resolved_price: string;
  price_list_used: boolean;
  method: string;
};

// ── List Operations ────────────────────────────────────────────

export async function listPriceListsApi(
  args: AuthArgs, onlyActive?: boolean, search?: string,
): Promise<PriceList[]> {
  return apiFetch<PriceList[]>('/sales/pricelists', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { only_active: onlyActive ? 'true' : undefined, search } as any,
  });
}

export async function getPriceListApi(args: AuthArgs, id: string): Promise<PriceList> {
  return apiFetch<PriceList>(`/sales/pricelists/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createPriceListApi(args: AuthArgs, req: CreatePriceListRequest): Promise<PriceList> {
  return apiFetch<PriceList>('/sales/pricelists', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updatePriceListApi(args: AuthArgs, id: string, req: CreatePriceListRequest): Promise<PriceList> {
  return apiFetch<PriceList>(`/sales/pricelists/${id}`, {
    method: 'PUT', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deletePriceListApi(args: AuthArgs, id: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/sales/pricelists/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Items ──────────────────────────────────────────────────────

export async function listItemsApi(args: AuthArgs, priceListId: string, search?: string): Promise<PriceListItem[]> {
  return apiFetch<PriceListItem[]>(`/sales/pricelists/${priceListId}/items`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { search } as any,
  });
}

export async function upsertItemApi(args: AuthArgs, priceListId: string, req: UpsertItemRequest): Promise<PriceListItem> {
  return apiFetch<PriceListItem>(`/sales/pricelists/${priceListId}/items`, {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteItemApi(args: AuthArgs, priceListId: string, itemId: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/sales/pricelists/${priceListId}/items/${itemId}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function bulkUpsertItemsApi(
  args: AuthArgs, priceListId: string, items: UpsertItemRequest[],
): Promise<{ upserted: number }> {
  return apiFetch<{ upserted: number }>(`/sales/pricelists/${priceListId}/items/bulk`, {
    method: 'POST', body: { items },
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function resolvePriceApi(args: AuthArgs, req: ResolvePriceRequest): Promise<ResolvePriceResponse> {
  return apiFetch<ResolvePriceResponse>('/sales/pricelists/resolve', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function setCustomerPriceListApi(
  args: AuthArgs, customerId: string, priceListId: string | null,
): Promise<{ updated: boolean }> {
  return apiFetch<{ updated: boolean }>(`/sales/customers/${customerId}/pricelist`, {
    method: 'PUT', body: { price_list_id: priceListId },
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ════════════════════════════════════════════════════════════════
// Coupons
// ════════════════════════════════════════════════════════════════

export type DiscountType = 'percentage' | 'fixed';

export type Coupon = {
  id: string;
  code: string;
  name: string;
  description: string;
  discount_type: DiscountType;
  discount_value: string;
  min_invoice_amount: string;
  max_discount_amount: string | null;
  valid_from: string;
  valid_to: string;
  max_usage_total: number | null;
  max_usage_per_customer: number;
  current_usage_count: number;
  is_active: boolean;
  created_at: string;
};

export type CreateCouponRequest = {
  code: string;
  name: string;
  description?: string;
  discount_type: DiscountType;
  discount_value: string;
  min_invoice_amount?: string;
  max_discount_amount?: string | null;
  valid_from: string;
  valid_to: string;
  max_usage_total?: number | null;
  max_usage_per_customer: number;
  is_active: boolean;
};

export type ValidateCouponRequest = {
  code: string;
  customer_id?: string | null;
  invoice_amount: string;
};

export type ValidateCouponResponse = {
  valid: boolean;
  coupon: Coupon | null;
  calculated_discount: string;
  error_code: string;
  error_message: string;
};

export async function listCouponsApi(
  args: AuthArgs, onlyActive?: boolean, onlyValid?: boolean, search?: string,
): Promise<Coupon[]> {
  return apiFetch<Coupon[]>('/sales/coupons', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      only_active: onlyActive ? 'true' : undefined,
      only_valid: onlyValid ? 'true' : undefined,
      search,
    } as any,
  });
}

export async function getCouponApi(args: AuthArgs, id: string): Promise<Coupon> {
  return apiFetch<Coupon>(`/sales/coupons/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createCouponApi(args: AuthArgs, req: CreateCouponRequest): Promise<Coupon> {
  return apiFetch<Coupon>('/sales/coupons', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateCouponApi(args: AuthArgs, id: string, req: CreateCouponRequest): Promise<Coupon> {
  return apiFetch<Coupon>(`/sales/coupons/${id}`, {
    method: 'PUT', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteCouponApi(args: AuthArgs, id: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/sales/coupons/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function validateCouponApi(args: AuthArgs, req: ValidateCouponRequest): Promise<ValidateCouponResponse> {
  return apiFetch<ValidateCouponResponse>('/sales/coupons/validate', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}
