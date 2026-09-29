/**
 * Inventory API — توابع fetch برای ماژول انبار
 */
import { apiFetch } from '@/lib/api';
import type {
  ProductCategory, Product, Warehouse, StockBalance,
  InventoryDocument, StockMovement, InvDocType, InvDocStatus,
  InventorySettings,
  InventoryBatch, InventorySerial, SerialStatus, StockCount,
} from '@/types/api';

type AuthArgs = { accessToken: string; tenantId: string };

// ── Categories ───────────────────────────────────────────────────

export async function listCategoriesApi(args: AuthArgs): Promise<ProductCategory[]> {
  return apiFetch<ProductCategory[]>('/inventory/categories', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createCategoryApi(
  args: AuthArgs,
  input: { parent_id?: string | null; code?: string; name: string; description?: string }
): Promise<ProductCategory> {
  return apiFetch<ProductCategory>('/inventory/categories', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function updateCategoryApi(
  args: AuthArgs, id: string,
  input: { code?: string; name: string; description?: string }
): Promise<ProductCategory> {
  return apiFetch<ProductCategory>(`/inventory/categories/${id}`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteCategoryApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/inventory/categories/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Products ────────────────────────────────────────────────────

export async function listProductsApi(
  args: AuthArgs,
  opts: { category?: string; type?: string; search?: string; active?: boolean } = {}
): Promise<Product[]> {
  return apiFetch<Product[]>('/inventory/products', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      category: opts.category,
      type: opts.type,
      search: opts.search,
      active: opts.active ? 'true' : undefined,
    },
  });
}

export async function searchProductsApi(args: AuthArgs, query: string): Promise<Product[]> {
  return apiFetch<Product[]>('/inventory/products/search', {
    accessToken: args.accessToken, tenantId: args.tenantId, query: { q: query },
  });
}

export async function getProductApi(args: AuthArgs, id: string): Promise<Product> {
  return apiFetch<Product>(`/inventory/products/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export type CreateProductInput = {
  category_id?: string | null;
  /** خالی = کد خودکار */
  code: string;
  name: string;
  description?: string;
  product_type: string;
  base_unit: string;
  valuation_method?: string;
  track_stock: boolean;
  tracking_mode?: 'none' | 'batch' | 'serial';
  min_stock_level?: string;
  max_stock_level?: string | null;
  reorder_point?: string | null;
  barcode?: string;
  sku?: string;
  tax_rate?: string;
  inventory_account_id?: string | null;
  cogs_account_id?: string | null;
  revenue_account_id?: string | null;
};

export async function createProductApi(args: AuthArgs, input: CreateProductInput): Promise<Product> {
  return apiFetch<Product>('/inventory/products', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export type UpdateProductInput = Omit<CreateProductInput, 'code' | 'product_type' | 'valuation_method' | 'track_stock'> & {
  /** کد جدید (یکتا در شرکت) */
  code?: string;
  is_active: boolean;
};

export async function updateProductApi(args: AuthArgs, id: string, input: UpdateProductInput): Promise<Product> {
  return apiFetch<Product>(`/inventory/products/${id}`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteProductApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/inventory/products/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Warehouses ──────────────────────────────────────────────────

export async function listWarehousesApi(args: AuthArgs): Promise<Warehouse[]> {
  return apiFetch<Warehouse[]>('/inventory/warehouses', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function getWarehouseApi(args: AuthArgs, id: string): Promise<Warehouse> {
  return apiFetch<Warehouse>(`/inventory/warehouses/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createWarehouseApi(
  args: AuthArgs,
  input: { code?: string; keeper_name?: string; phone?: string; name: string; description?: string; address?: string; is_default: boolean }
): Promise<Warehouse> {
  return apiFetch<Warehouse>('/inventory/warehouses', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function updateWarehouseApi(
  args: AuthArgs, id: string,
  input: { code: string; keeper_name?: string; phone?: string; name: string; description?: string; address?: string; is_active: boolean }
): Promise<Warehouse> {
  return apiFetch<Warehouse>(`/inventory/warehouses/${id}`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteWarehouseApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/inventory/warehouses/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function setDefaultWarehouseApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch(`/inventory/warehouses/${id}/set-default`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Documents ───────────────────────────────────────────────────

export type CreateDocumentInput = {
  fiscal_year_id: string;
  document_type: InvDocType;
  document_date: string;
  source_warehouse_id?: string | null;
  destination_warehouse_id?: string | null;
  reference?: string;
  counterparty_id?: string | null;
  counterparty_account_id?: string | null;
  description?: string;
  lines: Array<{
    product_id: string;
    quantity: string;
    unit_cost?: string;
    description?: string;
  }>;
};

export async function listDocumentsApi(
  args: AuthArgs,
  opts: {
    fiscal_year_id?: string;
    type?: InvDocType;
    status?: InvDocStatus;
    warehouse_id?: string;
    from_date?: string;
    to_date?: string;
  } = {}
): Promise<InventoryDocument[]> {
  return apiFetch<InventoryDocument[]>('/inventory/documents', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: opts as Record<string, string | undefined>,
  });
}

export async function getDocumentApi(args: AuthArgs, id: string): Promise<InventoryDocument> {
  return apiFetch<InventoryDocument>(`/inventory/documents/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createDocumentApi(args: AuthArgs, input: CreateDocumentInput): Promise<InventoryDocument> {
  return apiFetch<InventoryDocument>('/inventory/documents', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function updateDocumentApi(args: AuthArgs, id: string, input: CreateDocumentInput): Promise<InventoryDocument> {
  return apiFetch<InventoryDocument>(`/inventory/documents/${id}`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteDocumentApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/inventory/documents/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function confirmDocumentApi(args: AuthArgs, id: string): Promise<InventoryDocument> {
  return apiFetch<InventoryDocument>(`/inventory/documents/${id}/confirm`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function voidDocumentApi(args: AuthArgs, id: string, reason?: string): Promise<void> {
  await apiFetch(`/inventory/documents/${id}/void`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
    body: { reason: reason ?? '' },
  });
}

// ── Stock & Reports ─────────────────────────────────────────────

export async function listStockApi(args: AuthArgs, warehouseId?: string): Promise<StockBalance[]> {
  return apiFetch<StockBalance[]>('/inventory/stock', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { warehouse_id: warehouseId },
  });
}

export async function productStockApi(args: AuthArgs, productId: string): Promise<Array<{
  product_id: string; warehouse_id: string;
  quantity: string; avg_cost: string; total_value: string;
}>> {
  return apiFetch(`/inventory/stock/products/${productId}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function lastPurchasePriceApi(args: AuthArgs, productId: string): Promise<{
  found: boolean; unit_cost: string; date: string | null;
}> {
  return apiFetch(`/inventory/products/${productId}/last-purchase-price`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export type GoodsMovementRow = {
  product_id: string; product_code: string; product_name: string; base_unit: string;
  opening_qty: string; opening_value: string;
  in_qty: string; in_value: string;
  out_qty: string; out_value: string;
  closing_qty: string; closing_value: string;
};

export type ProductUnitInput = {
  unit_name: string;
  conversion_to_base: string;
  barcode?: string;
};

export async function listProductUnitsApi(args: AuthArgs, productId: string): Promise<import('@/types/api').ProductUnit[]> {
  return apiFetch(`/inventory/products/${productId}/units`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function replaceProductUnitsApi(
  args: AuthArgs, productId: string, units: ProductUnitInput[]
): Promise<import('@/types/api').ProductUnit[]> {
  return apiFetch(`/inventory/products/${productId}/units`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
    method: 'PUT', body: { units },
  });
}

export async function goodsMovementApi(
  args: AuthArgs,
  opts: { warehouse_id?: string; from_date?: string; to_date?: string; product_ids?: string } = {}
): Promise<GoodsMovementRow[]> {
  return apiFetch<GoodsMovementRow[]>('/inventory/reports/goods-movement', {
    accessToken: args.accessToken, tenantId: args.tenantId, query: opts,
  });
}

export async function kardexApi(
  args: AuthArgs, productId: string,
  opts: { warehouse_id?: string; from_date?: string; to_date?: string } = {}
): Promise<StockMovement[]> {
  return apiFetch<StockMovement[]>(`/inventory/reports/kardex/${productId}`, {
    accessToken: args.accessToken, tenantId: args.tenantId, query: opts,
  });
}

export async function lowStockApi(args: AuthArgs): Promise<StockBalance[]> {
  return apiFetch<StockBalance[]>('/inventory/reports/low-stock', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Settings ──────────────────────────────────────────────────

export type UpdateSettingsInput = {
  default_inventory_account_id?: string;
  default_cogs_account_id?: string;
  default_revenue_account_id?: string;
  default_purchase_payable_account_id?: string;
  default_sales_receivable_account_id?: string;
  default_cash_account_id?: string;
  default_inventory_gain_account_id?: string;
  default_inventory_loss_account_id?: string;
  auto_post_journal: boolean;
  require_counterparty: boolean;
  allow_negative_stock: boolean;
};

export async function getInventorySettingsApi(args: AuthArgs): Promise<InventorySettings> {
  return apiFetch<InventorySettings>('/inventory/settings', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateInventorySettingsApi(args: AuthArgs, input: UpdateSettingsInput): Promise<InventorySettings> {
  return apiFetch<InventorySettings>('/inventory/settings', {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export type InventoryValuationRow = {
  warehouse_id: string;
  warehouse_name: string;
  item_count: number;
  total_quantity: string;
  total_value: string;
};

export async function valuationApi(args: AuthArgs): Promise<InventoryValuationRow[]> {
  return apiFetch<InventoryValuationRow[]>('/inventory/reports/valuation', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ════════════════════════════════════════════════════════════════
// Phase 4.2: Product Image Upload
// ════════════════════════════════════════════════════════════════

export type UploadImageResponse = {
  image_url: string;
  key: string;
};

/**
 * uploadProductImageApi — آپلود عکس برای یک محصول
 * multipart/form-data با field "image"
 *
 * Note: این تابع از apiFetch استفاده نمی‌کند چون multipart-only است
 * مستقیماً fetch خام را با token صدا می‌زند.
 */
export async function uploadProductImageApi(
  args: AuthArgs,
  productId: string,
  file: File,
): Promise<UploadImageResponse> {
  const API_URL = process.env.NEXT_PUBLIC_API_LOCAL_URL ?? '/api/v1';
  const formData = new FormData();
  formData.append('image', file);

  const response = await fetch(`${API_URL}/inventory/products/${productId}/image`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${args.accessToken}`,
      'X-Tenant-ID': args.tenantId,
      // مهم: Content-Type را خودمان set نکنیم؛ FormData boundary را تنظیم می‌کند
    },
    body: formData,
  });

  let payload: { success: boolean; data?: UploadImageResponse; error?: { code: string; message: string } };
  try {
    payload = await response.json();
  } catch {
    throw new Error('پاسخ نامعتبر از سرور');
  }
  if (!payload.success) {
    throw new Error(payload.error?.message ?? 'خطا در آپلود');
  }
  return payload.data as UploadImageResponse;
}

export async function deleteProductImageApi(
  args: AuthArgs, productId: string,
): Promise<void> {
  return apiFetch<void>(`/inventory/products/${productId}/image`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── بچ/سری ساخت و انقضا ──────────────────────────────────────
export async function listBatchesApi(args: AuthArgs, productId: string, warehouseId?: string): Promise<InventoryBatch[]> {
  return apiFetch<InventoryBatch[]>(`/inventory/products/${productId}/batches`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: warehouseId ? { warehouse_id: warehouseId } : undefined,
  });
}

export async function createBatchApi(args: AuthArgs, input: {
  product_id: string; warehouse_id: string; batch_number: string;
  manufacture_date?: string; expiry_date?: string; quantity: string; unit_cost: string;
}): Promise<InventoryBatch> {
  return apiFetch<InventoryBatch>('/inventory/batches', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function listExpiringBatchesApi(args: AuthArgs, withinDays = 90): Promise<InventoryBatch[]> {
  return apiFetch<InventoryBatch[]>('/inventory/reports/expiring-batches', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { within_days: String(withinDays) },
  });
}

// ── شماره سریال ──────────────────────────────────────────────
export async function listSerialsApi(args: AuthArgs, productId: string, status?: SerialStatus): Promise<InventorySerial[]> {
  return apiFetch<InventorySerial[]>(`/inventory/products/${productId}/serials`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: status ? { status } : undefined,
  });
}

export async function createSerialsApi(args: AuthArgs, input: {
  product_id: string; warehouse_id?: string; serial_numbers: string[]; unit_cost: string; batch_id?: string;
}): Promise<InventorySerial[]> {
  return apiFetch<InventorySerial[]>('/inventory/serials', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function updateSerialStatusApi(args: AuthArgs, id: string, status: SerialStatus, warehouseId?: string): Promise<void> {
  return apiFetch<void>(`/inventory/serials/${id}/status`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId,
    body: { status, warehouse_id: warehouseId },
  });
}

// ── انبارگردانی ──────────────────────────────────────────────
export async function listStockCountsApi(args: AuthArgs): Promise<StockCount[]> {
  return apiFetch<StockCount[]>('/inventory/stock-counts', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function getStockCountApi(args: AuthArgs, id: string): Promise<StockCount> {
  return apiFetch<StockCount>(`/inventory/stock-counts/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function startStockCountApi(args: AuthArgs, warehouseId: string, description: string): Promise<StockCount> {
  return apiFetch<StockCount>('/inventory/stock-counts', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
    body: { warehouse_id: warehouseId, description },
  });
}

export async function recordStockCountApi(args: AuthArgs, id: string, lines: { product_id: string; counted_quantity: string; note?: string }[]): Promise<StockCount> {
  return apiFetch<StockCount>(`/inventory/stock-counts/${id}/record`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: { lines },
  });
}

export async function finalizeStockCountApi(args: AuthArgs, id: string): Promise<StockCount> {
  return apiFetch<StockCount>(`/inventory/stock-counts/${id}/finalize`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function cancelStockCountApi(args: AuthArgs, id: string): Promise<void> {
  return apiFetch<void>(`/inventory/stock-counts/${id}/cancel`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── افزوده‌های محلی: گالری تصاویر و پیوست ─────────────────────
export type ProductImage = {
  id: string; thumb_url: string; card_url: string; large_url: string;
  width: number; height: number; alt_text: string; sort_order: number; is_primary: boolean;
};
export type LineAttachment = {
  id: string; line_id: string; file_name: string; file_url: string;
  content_type: string; size_bytes: number; note: string; created_at: string;
};
export async function uploadGalleryImageApi(args: AuthArgs, productId: string, file: File): Promise<ProductImage> {
  const form = new FormData();
  form.append('image', file);
  return uploadMultipart<ProductImage>(args, `/inventory/products/${productId}/images`, form);
}

export async function listGalleryImagesApi(args: AuthArgs, productId: string): Promise<ProductImage[]> {
  return apiFetch<ProductImage[]>(`/inventory/products/${productId}/images`, { accessToken: args.accessToken, tenantId: args.tenantId });
}

export async function deleteGalleryImageApi(args: AuthArgs, imageId: string): Promise<void> {
  await apiFetch(`/inventory/products/images/${imageId}`, { accessToken: args.accessToken, tenantId: args.tenantId, method: 'DELETE' });
}

export async function setPrimaryGalleryImageApi(args: AuthArgs, productId: string, imageId: string): Promise<void> {
  await apiFetch(`/inventory/products/images/${imageId}/primary`, { accessToken: args.accessToken, tenantId: args.tenantId, method: 'PUT', body: { product_id: productId } });
}

export async function reorderGalleryImagesApi(args: AuthArgs, productId: string, ids: string[]): Promise<void> {
  await apiFetch(`/inventory/products/${productId}/images/order`, { accessToken: args.accessToken, tenantId: args.tenantId, method: 'PUT', body: { ids } });
}

export async function uploadLineAttachmentApi(args: AuthArgs, docId: string, lineId: string, file: File, note = ''): Promise<LineAttachment> {
  const form = new FormData();
  form.append('file', file);
  if (note) form.append('note', note);
  return uploadMultipart<LineAttachment>(args, `/sales/documents/${docId}/lines/${lineId}/attachments`, form);
}

async function uploadMultipart<T>(args: AuthArgs, path: string, form: FormData): Promise<T> {
  const API_URL = process.env.NEXT_PUBLIC_API_LOCAL_URL ?? '/api/v1';
  const response = await fetch(`${API_URL}${path}`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${args.accessToken}`, 'X-Tenant-ID': args.tenantId },
    body: form,
  });
  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(json?.error?.message ?? json?.message ?? `HTTP ${response.status}`);
  }
  return (json?.data ?? json) as T;
}
