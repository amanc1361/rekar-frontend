"use server";

import { apiAuthed } from "@/lib/auth/session";
import { getErrorMessage } from "@/lib/api";
import type { TemplatePackage } from "@/features/shopfront/templates";
export type { TemplatePackage } from "@/features/shopfront/templates";

type R<T> =
  { status: "success"; data: T } | { status: "error"; message: string };
async function run<T>(fn: () => Promise<T>): Promise<R<T>> {
  try {
    return { status: "success", data: await fn() };
  } catch (e) {
    return { status: "error", message: getErrorMessage(e) };
  }
}

export type ShopSettings = {
  enabled: boolean;
  display_name: string;
  warehouse_id: string | null;
  price_list_id: string | null;
  bank_account_id: string | null;
  cod_cash_account_id: string | null;
  order_expiry_minutes: number;
  cash_on_delivery: boolean;
  online_payment: boolean;
  auto_list_products: boolean;
};
export type ShopDomain = {
  id: string;
  hostname: string;
  status: "pending" | "verified";
  verification_name: string;
  verification_value: string;
  verified_at: string | null;
  created_at: string;
};
export type DomainRoutingSettings = {
  platform_hosts: string[];
  storefront_base_domain: string;
  cname_target: string;
};
export type ConnectorScope =
  "catalog:read" | "orders:write" | "orders:read" | "events:read" | "payments:write";
export type ConnectorKey = {
  id: string;
  name: string;
  key_prefix: string;
  scopes: ConnectorScope[];
  allowed_origins: string[];
  last_used_at: string | null;
  expires_at: string | null;
  revoked_at: string | null;
  created_at: string;
};
export type CreatedConnectorKey = ConnectorKey & { secret: string };
export type WebhookEvent =
  | "product.updated"
  | "product.deleted"
  | "store.updated"
  | "shipping.updated"
  | "order.created"
  | "order.updated";
export type WebhookEndpoint = {
  id: string;
  name: string;
  url: string;
  events: WebhookEvent[];
  is_active: boolean;
  last_success_at: string | null;
  last_failure_at: string | null;
  consecutive_failures: number;
  created_at: string;
};
export type CreatedWebhookEndpoint = WebhookEndpoint & {
  signing_secret: string;
};
export type WebhookDelivery = {
  id: string;
  change_version: number;
  event_type: WebhookEvent;
  resource_type: string;
  resource_id: string;
  status: "pending" | "delivering" | "succeeded" | "dead";
  attempts: number;
  response_code: number | null;
  last_error: string;
  created_at: string;
  updated_at: string;
};
export type StorefrontTemplate = {
  id: string;
  source: "builtin" | "imported" | "custom";
  owned: boolean;
  created_at: string;
  published_at?: string;
  has_draft: boolean;
  installed_version?: number;
  update_available?: boolean;
  package: TemplatePackage;
  published_package?: TemplatePackage;
  category?: string;
  tags?: string[];
  preview_image_url?: string;
  gallery_image_urls?: string[];
  release_notes?: string;
  min_engine_version?: number;
  max_engine_version?: number;
  required_module_keys?: string[];
  compatible?: boolean;
  compatibility_message?: string;
  missing_dependencies?: string[];
  featured?: boolean;
};
export type StorefrontTemplateVersion = {
  id: string;
  revision: number;
  published_at: string;
  package: TemplatePackage;
};
export type PageBlock = {
  id: string;
  kind: "heading" | "text" | "callout" | "cta" | "image";
  title?: string;
  text?: string;
  label?: string;
  url?: string;
  image_url?: string;
};
export type PagePackage = {
  schema_version: 1;
  slug: string;
  title: string;
  meta_title?: string;
  meta_description?: string;
  blocks: PageBlock[];
};
export type StorefrontPage = {
  id: string;
  is_published: boolean;
  has_draft: boolean;
  created_at: string;
  published_at?: string;
  package: PagePackage;
  published_package?: PagePackage;
};
export type StorefrontPageVersion = {
  id: string;
  revision: number;
  published_at: string;
  package: PagePackage;
};
export type StorefrontMedia = {
  id: string;
  original_name: string;
  alt_text: string;
  thumb_url: string;
  card_url: string;
  large_url: string;
  width: number;
  height: number;
  size_bytes: number;
  created_at: string;
};
export type ModulePackage = {
  schema_version: 1;
  key: string;
  name: string;
  description: string;
  version: number;
  slot: "before_catalog" | "after_catalog" | "floating";
  kind: "announcement" | "benefits" | "contact";
  config: Record<string, unknown>;
};
export type StorefrontModule = {
  id: string;
  source: "builtin" | "imported" | "custom";
  owned: boolean;
  enabled: boolean;
  sort_order: number;
  has_draft: boolean;
  installed_version?: number;
  update_available?: boolean;
  published_at?: string;
  category?: string;
  tags?: string[];
  preview_image_url?: string;
  gallery_image_urls?: string[];
  release_notes?: string;
  min_engine_version?: number;
  max_engine_version?: number;
  required_module_keys?: string[];
  compatible?: boolean;
  compatibility_message?: string;
  missing_dependencies?: string[];
  required_by?: string[];
  featured?: boolean;
  package: ModulePackage;
  published_package?: ModulePackage;
};
export type StorefrontModuleVersion = {
  id: string;
  revision: number;
  published_at: string;
  package: ModulePackage;
};
export type MarketplaceCatalogVersion = {
  id: string;
  revision: number;
  published_at: string;
  release_notes: string;
  min_engine_version?: number;
  max_engine_version?: number;
  required_module_keys?: string[];
  package: TemplatePackage | ModulePackage;
};
export type MarketplaceCatalogInstallResult = {
  kind: "templates" | "modules";
  installed_dependencies: string[];
  template?: StorefrontTemplate;
  module?: StorefrontModule;
};
export type StorefrontBundle = {
  schema_version: 1;
  kind: "rekar-storefront-bundle";
  name: string;
  exported_at: string;
  templates: TemplatePackage[];
  pages: PagePackage[];
  modules: ModulePackage[];
};
export type StorefrontBundleImportResult = {
  templates: number;
  pages: number;
  modules: number;
  media?: number;
};
export type StorefrontBundlePreviewItem = {
  kind: "template" | "page" | "module";
  key: string;
  name: string;
  action: "create" | "update" | "unchanged" | "conflict";
  incoming_version?: number;
  current_version?: number;
  has_local_draft: boolean;
  reason?: string;
};
export type StorefrontBundlePreview = {
  safe_to_import: boolean;
  creates: number;
  updates: number;
  unchanged: number;
  conflicts: number;
  media_creates: number;
  media_unchanged: number;
  items: StorefrontBundlePreviewItem[];
};
export type OrderLine = {
  variant_id: string;
  item_name: string;
  quantity: string;
  unit_price: string;
  line_total: string;
};
export type ShopOrder = {
  id: string;
  order_number: number;
  status: OrderStatus;
  party_id: string | null;
  customer_name: string;
  mobile: string;
  email: string;
  province: string;
  city: string;
  address: string;
  postal_code: string;
  note: string;
  shipping_name: string;
  shipping_cost: string;
  subtotal: string;
  total: string;
  payment_method: "online" | "cod";
  paid_at: string | null;
  invoice_id: string | null;
  receipt_id: string | null;
  return_id: string | null;
  refund_id: string | null;
  refund_status: "none" | "pending" | "completed";
  refund_amount: string;
  refund_reference: string;
 shipping_carrier?: string; shipping_tracking_code?: string; shipping_tracking_url?: string; coupon_code?: string; discount_amount?: string;
  expires_at: string | null;
  created_at: string;
  lines: OrderLine[];
};
export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "expired"
  | "returned"
  | "refunded";
export type StorefrontReturnRequest = {
  id: string; order_id: string; order_number: number; reason: string;
  status: "pending" | "processing" | "approved" | "rejected"; admin_note: string;
  reviewed_at: string | null; created_at: string;
 lines?: {variant_id:string;quantity:string}[];return_id?:string;refund_id?:string;refund_amount?:string;
};

export const shopSettingsAction = async (tenantId: string) =>
  run(() => apiAuthed<ShopSettings>("/shop/settings", { tenantId }));
export const saveShopSettingsAction = async (
  tenantId: string,
  body: Pick<
    ShopSettings,
    | "warehouse_id"
    | "price_list_id"
    | "bank_account_id"
    | "cod_cash_account_id"
    | "order_expiry_minutes"
    | "auto_list_products"
  >,
) =>
  run(() =>
    apiAuthed<ShopSettings>("/shop/settings", {
      tenantId,
      method: "PUT",
      body,
    }),
  );
export const shopDomainsAction = async (tenantId: string) =>
  run(() => apiAuthed<ShopDomain[]>("/shop/domains", { tenantId }));
export const shopDomainRoutingAction = async (tenantId: string) =>
  run(() =>
    apiAuthed<DomainRoutingSettings>("/shop/domain-routing", { tenantId }),
  );
export const createShopDomainAction = async (
  tenantId: string,
  hostname: string,
) =>
  run(() =>
    apiAuthed<ShopDomain>("/shop/domains", {
      tenantId,
      method: "POST",
      body: { hostname },
    }),
  );
export const verifyShopDomainAction = async (tenantId: string, id: string) =>
  run(() =>
    apiAuthed<ShopDomain>(`/shop/domains/${id}/verify`, {
      tenantId,
      method: "POST",
    }),
  );
export const deleteShopDomainAction = async (tenantId: string, id: string) =>
  run(() =>
    apiAuthed<{ deleted: boolean }>(`/shop/domains/${id}`, {
      tenantId,
      method: "DELETE",
    }),
  );
export const connectorKeysAction = async (tenantId: string) =>
  run(() => apiAuthed<ConnectorKey[]>("/shop/api-keys", { tenantId }));
export const createConnectorKeyAction = async (
  tenantId: string,
  body: { name: string; scopes: ConnectorScope[]; allowed_origins: string[] },
) =>
  run(() =>
    apiAuthed<CreatedConnectorKey>("/shop/api-keys", {
      tenantId,
      method: "POST",
      body,
    }),
  );
export const revokeConnectorKeyAction = async (tenantId: string, id: string) =>
  run(() =>
    apiAuthed<{ revoked: boolean }>(`/shop/api-keys/${id}`, {
      tenantId,
      method: "DELETE",
    }),
  );
export const webhookEndpointsAction = async (tenantId: string) =>
  run(() => apiAuthed<WebhookEndpoint[]>("/shop/webhooks", { tenantId }));
export const createWebhookEndpointAction = async (
  tenantId: string,
  body: { name: string; url: string; events: WebhookEvent[] },
) =>
  run(() =>
    apiAuthed<CreatedWebhookEndpoint>("/shop/webhooks", {
      tenantId,
      method: "POST",
      body,
    }),
  );
export const deleteWebhookEndpointAction = async (
  tenantId: string,
  id: string,
) =>
  run(() =>
    apiAuthed<{ deleted: boolean }>(`/shop/webhooks/${id}`, {
      tenantId,
      method: "DELETE",
    }),
  );
export const webhookDeliveriesAction = async (tenantId: string, id: string) =>
  run(() =>
    apiAuthed<WebhookDelivery[]>(`/shop/webhooks/${id}/deliveries`, {
      tenantId,
      query: { limit: "30" },
    }),
  );
export const retryWebhookDeliveryAction = async (
  tenantId: string,
  id: string,
) =>
  run(() =>
    apiAuthed<{ queued: boolean }>(`/shop/webhook-deliveries/${id}/retry`, {
      tenantId,
      method: "POST",
    }),
  );
export const storefrontTemplatesAction = async (tenantId: string) =>
  run(() => apiAuthed<StorefrontTemplate[]>("/shop/templates", { tenantId }));
export const importStorefrontTemplateAction = async (
  tenantId: string,
  packageBody: TemplatePackage,
) =>
  run(() =>
    apiAuthed<StorefrontTemplate>("/shop/templates/import", {
      tenantId,
      method: "POST",
      body: packageBody,
    }),
  );
export const activateStorefrontTemplateAction = async (
  tenantId: string,
  id: string,
) =>
  run(() =>
    apiAuthed<StorefrontTemplate>(`/shop/templates/${id}/activate`, {
      tenantId,
      method: "POST",
    }),
  );
export const storefrontTemplateVersionsAction = async (
  tenantId: string,
  id: string,
) =>
  run(() =>
    apiAuthed<StorefrontTemplateVersion[]>(`/shop/templates/${id}/versions`, {
      tenantId,
    }),
  );
export const marketplaceCatalogVersionsAction = async (
  tenantId: string,
  kind: "templates" | "modules",
  id: string,
) => run(() => apiAuthed<MarketplaceCatalogVersion[]>(`/shop/catalog/${kind}/${id}/versions`, { tenantId }));
export const installMarketplaceCatalogItemAction = async (tenantId: string, kind: "templates" | "modules", id: string) =>
  run(() => apiAuthed<MarketplaceCatalogInstallResult>(`/shop/catalog/${kind}/${id}/install`, { tenantId, method: "POST" }));
export const installMarketplaceTemplateVersionAction = async (tenantId: string, id: string, versionId: string) =>
  run(() => apiAuthed<StorefrontTemplate>(`/shop/catalog/templates/${id}/versions/${versionId}/install`, { tenantId, method: "POST" }));
export const installMarketplaceModuleVersionAction = async (tenantId: string, id: string, versionId: string) =>
  run(() => apiAuthed<StorefrontModule>(`/shop/catalog/modules/${id}/versions/${versionId}/install`, { tenantId, method: "POST" }));
export const restoreStorefrontTemplateVersionAction = async (
  tenantId: string,
  id: string,
  versionId: string,
) =>
  run(() =>
    apiAuthed<StorefrontTemplate>(
      `/shop/templates/${id}/versions/${versionId}/restore`,
      { tenantId, method: "POST" },
    ),
  );
export const deleteStorefrontTemplateAction = async (
  tenantId: string,
  id: string,
) =>
  run(() =>
    apiAuthed<{ deleted: boolean }>(`/shop/templates/${id}`, {
      tenantId,
      method: "DELETE",
    }),
  );
export const storefrontPagesAction = async (tenantId: string) =>
  run(() => apiAuthed<StorefrontPage[]>("/shop/pages", { tenantId }));
export const saveStorefrontPageAction = async (
  tenantId: string,
  body: PagePackage,
) =>
  run(() =>
    apiAuthed<StorefrontPage>("/shop/pages", {
      tenantId,
      method: "PUT",
      body,
    }),
  );
export const publishStorefrontPageAction = async (
  tenantId: string,
  id: string,
) =>
  run(() =>
    apiAuthed<StorefrontPage>(`/shop/pages/${id}/publish`, {
      tenantId,
      method: "POST",
    }),
  );
export const unpublishStorefrontPageAction = async (
  tenantId: string,
  id: string,
) =>
  run(() =>
    apiAuthed<StorefrontPage>(`/shop/pages/${id}/unpublish`, {
      tenantId,
      method: "POST",
    }),
  );
export const deleteStorefrontPageAction = async (
  tenantId: string,
  id: string,
) =>
  run(() =>
    apiAuthed<{ deleted: boolean }>(`/shop/pages/${id}`, {
      tenantId,
      method: "DELETE",
    }),
  );
export const storefrontPageVersionsAction = async (
  tenantId: string,
  id: string,
) =>
  run(() =>
    apiAuthed<StorefrontPageVersion[]>(`/shop/pages/${id}/versions`, {
      tenantId,
    }),
  );
export const restoreStorefrontPageVersionAction = async (
  tenantId: string,
  id: string,
  versionId: string,
) =>
  run(() =>
    apiAuthed<StorefrontPage>(
      `/shop/pages/${id}/versions/${versionId}/restore`,
      { tenantId, method: "POST" },
    ),
  );
export const storefrontMediaAction = async (tenantId: string) =>
  run(() => apiAuthed<StorefrontMedia[]>("/shop/media", { tenantId }));
export const uploadStorefrontMediaAction = async (
  tenantId: string,
  body: FormData,
) =>
  run(() =>
    apiAuthed<StorefrontMedia>("/shop/media", {
      tenantId,
      method: "POST",
      body,
    }),
  );
export const updateStorefrontMediaAltAction = async (
  tenantId: string,
  id: string,
  altText: string,
) =>
  run(() =>
    apiAuthed<StorefrontMedia>(`/shop/media/${id}`, {
      tenantId,
      method: "PUT",
      body: { alt_text: altText },
    }),
  );
export const deleteStorefrontMediaAction = async (
  tenantId: string,
  id: string,
) =>
  run(() =>
    apiAuthed<{ deleted: boolean }>(`/shop/media/${id}`, {
      tenantId,
      method: "DELETE",
    }),
  );
export const storefrontModulesAction = async (tenantId: string) =>
  run(() => apiAuthed<StorefrontModule[]>("/shop/modules", { tenantId }));
export const importStorefrontModuleAction = async (
  tenantId: string,
  packageBody: ModulePackage,
) =>
  run(() =>
    apiAuthed<StorefrontModule>("/shop/modules/import", {
      tenantId,
      method: "POST",
      body: packageBody,
    }),
  );
export const setStorefrontModuleStateAction = async (
  tenantId: string,
  id: string,
  enabled: boolean,
  sort_order: number,
) =>
  run(() =>
    apiAuthed<StorefrontModule>(`/shop/modules/${id}/state`, {
      tenantId,
      method: "PUT",
      body: { enabled, sort_order },
    }),
  );
export const publishStorefrontModuleAction = async (
  tenantId: string,
  id: string,
) =>
  run(() =>
    apiAuthed<StorefrontModule>(`/shop/modules/${id}/publish`, {
      tenantId,
      method: "POST",
    }),
  );
export const storefrontModuleVersionsAction = async (
  tenantId: string,
  id: string,
) =>
  run(() =>
    apiAuthed<StorefrontModuleVersion[]>(`/shop/modules/${id}/versions`, {
      tenantId,
    }),
  );
export const restoreStorefrontModuleVersionAction = async (
  tenantId: string,
  id: string,
  versionId: string,
) =>
  run(() =>
    apiAuthed<StorefrontModule>(
      `/shop/modules/${id}/versions/${versionId}/restore`,
      { tenantId, method: "POST" },
    ),
  );
export const deleteStorefrontModuleAction = async (
  tenantId: string,
  id: string,
) =>
  run(() =>
    apiAuthed<{ deleted: boolean }>(`/shop/modules/${id}`, {
      tenantId,
      method: "DELETE",
    }),
  );
export const exportStorefrontBundleAction = async (tenantId: string) =>
  run(() => apiAuthed<StorefrontBundle>("/shop/bundle", { tenantId }));
export const previewStorefrontBundleAction = async (
  tenantId: string,
  bundle: StorefrontBundle,
) =>
  run(() =>
    apiAuthed<StorefrontBundlePreview>("/shop/bundle/preview", {
      tenantId,
      method: "POST",
      body: bundle,
    }),
  );
export const importStorefrontBundleAction = async (
  tenantId: string,
  bundle: StorefrontBundle,
) =>
  run(() =>
    apiAuthed<StorefrontBundleImportResult>("/shop/bundle/import", {
      tenantId,
      method: "POST",
      body: bundle,
    }),
  );
export const shopOrdersAction = async (tenantId: string, status = "") =>
  run(() =>
    apiAuthed<ShopOrder[]>("/shop/orders", {
      tenantId,
      query: status ? { status } : {},
    }),
  );
export const shopOrderAction = async (tenantId: string, id: string) =>
  run(() => apiAuthed<ShopOrder>(`/shop/orders/${id}`, { tenantId }));
export const setOrderStatusAction = async (
  tenantId: string,
  id: string,
  status: OrderStatus,
) =>
  run(() =>
    apiAuthed<ShopOrder>(`/shop/orders/${id}/status`, {
      tenantId,
      method: "POST",
      body: { status },
    }),
  );
export const markOrderPaidAction = async (
  tenantId: string,
  id: string,
  reference: string,
) =>
  run(() =>
    apiAuthed<ShopOrder>(`/shop/orders/${id}/mark-paid`, {
      tenantId,
      method: "POST",
      body: { reference },
    }),
  );

export const returnOrderAction = async (
  tenantId: string,
  id: string,
  clientRequestId: string,
  description: string,
) =>
  run(() =>
    apiAuthed<ShopOrder>(`/shop/orders/${id}/return`, {
      tenantId,
      method: "POST",
      body: { client_request_id: clientRequestId, description },
    }),
  );

export const confirmOrderRefundAction = async (
  tenantId: string,
  id: string,
  reference: string,
) =>
  run(() =>
    apiAuthed<ShopOrder>(`/shop/orders/${id}/confirm-refund`, {
      tenantId,
      method: "POST",
      body: { reference },
    }),
  );

export const returnRequestsAction = async (tenantId: string, status = "pending") =>
  run(() => apiAuthed<StorefrontReturnRequest[]>("/shop/return-requests", { tenantId, query: status ? { status } : {} }));
export const reviewReturnRequestAction = async (tenantId: string, id: string, approve: boolean, note: string) =>
  run(() => apiAuthed<StorefrontReturnRequest>(`/shop/return-requests/${id}/review`, { tenantId, method: "POST", body: { approve, note } }));

/** کالاهای فروشگاه (پنل) */
export type ShopProduct = {
  id: string;
  code: string;
  name: string;
  category: string;
  image: string;
  variants: number;
  min_price: string | null;
  available: string;
  is_listed: boolean;
  is_featured: boolean;
  online_title: string;
  online_short_desc: string;
  online_description: string;
  sort_order: number;
 online_brand?:string;
};
export type Listing = Pick<
  ShopProduct,
  | "is_listed"
  | "is_featured"
  | "online_title"
  | "online_short_desc"
  | "online_description"
  | "sort_order"
 | "online_brand"
>;
export const shopProductsAction = async (
  tenantId: string,
  q: string,
  listed: string,
  page: number,
) =>
  run(() =>
    apiAuthed<{ items: ShopProduct[]; total: number }>("/shop/products", {
      tenantId,
      query: { q, listed, page: String(page), limit: "50" },
    }),
  );
export const saveListingAction = async (
  tenantId: string,
  id: string,
  body: Listing,
) =>
  run(() =>
    apiAuthed<void>(`/shop/products/${id}`, { tenantId, method: "PUT", body }),
  );
export const bulkListAction = async (
  tenantId: string,
  ids: string[],
  listed: boolean,
) =>
  run(() =>
    apiAuthed<{ updated: number }>("/shop/products/bulk", {
      tenantId,
      method: "POST",
      body: { product_ids: ids, is_listed: listed },
    }),
  );
