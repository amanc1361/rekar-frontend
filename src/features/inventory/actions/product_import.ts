'use server';

import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';

async function readJsonSafe(response: Response): Promise<{ ok: true; payload: any } | { ok: false; message: string }> {
  const text = await response.text();
  const ct = response.headers.get('content-type') ?? '';
  if (!ct.includes('application/json') && text.trim().startsWith('<')) {
    return {
      ok: false,
      message: `سرور به‌جای داده، یک صفحه‌ی وب برگرداند (کد ${response.status}). آدرس سرویس backend (NEXT_PUBLIC_API_URL) را روی سرور بررسی کنید.`,
    };
  }
  try {
    return { ok: true, payload: JSON.parse(text) };
  } catch {
    return { ok: false, message: `پاسخ نامعتبر از سرور (کد ${response.status}).` };
  }
}

export type ProductImportError = { code: string; title: string; message: string };

export type ProductImportResult = {
  total_rows: number;
  created: number;
  updated: number;
  categories_created: string[];
  skipped: number;
  failed: number;
  errors: ProductImportError[];
};

export type ProductInspectResult = {
  sheets: string[];
  headers: string[];
  sample_rows: string[][];
  total_rows: number;
  suggested: Record<string, number>;
};

export type ProductColumnMapping = {
  category?: number;
  subcategory?: number;
  code?: number;
  name?: number;
  base_unit?: number;
  barcode?: number;
  sku?: number;
  description?: number;
};

type ActionResult<T> =
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';

export async function inspectProductFileAction(
  tenantId: string,
  formData: FormData,
): Promise<ActionResult<ProductInspectResult>> {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) return { status: 'error', message: 'وارد نشده‌اید' };
    const response = await fetch(`${API_URL}/inventory/import/inspect`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'X-Tenant-ID': tenantId },
      body: formData,
    });
    const parsed = await readJsonSafe(response);
    if (!parsed.ok) return { status: 'error', message: parsed.message };
    const payload = parsed.payload;
    if (!payload.success) {
      return { status: 'error', message: payload.error?.message ?? 'خطا در بررسی فایل' };
    }
    return { status: 'success', data: payload.data as ProductInspectResult };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function importProductsAction(
  tenantId: string,
  formData: FormData,
  mapping: ProductColumnMapping,
  dryRun: boolean,
  sheet?: string,
  options?: { createCategories: boolean; updateCategories: boolean },
): Promise<ActionResult<ProductImportResult>> {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) return { status: 'error', message: 'وارد نشده‌اید' };
    formData.set('create_categories', options?.createCategories ? 'true' : 'false');
    formData.set('update_categories', options?.updateCategories ? 'true' : 'false');
    formData.set('mapping', JSON.stringify(mapping));
    formData.set('dry_run', dryRun ? 'true' : 'false');
    if (sheet) formData.set('sheet', sheet);
    const response = await fetch(`${API_URL}/inventory/import/products`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'X-Tenant-ID': tenantId },
      body: formData,
    });
    const parsed = await readJsonSafe(response);
    if (!parsed.ok) return { status: 'error', message: parsed.message };
    const payload = parsed.payload;
    if (!payload.success) {
      return { status: 'error', message: payload.error?.message ?? 'خطا در بارگذاری کالاها' };
    }
    return { status: 'success', data: payload.data as ProductImportResult };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ─── بارگذاری موجودی اولیه ────────────────────────────────────────

export type OpeningStockColumnMapping = {
  product_code?: number;
  quantity?: number;
  unit_cost?: number;
};

export type OpeningStockResult = {
  total_rows: number;
  lines_added: number;
  skipped: number;
  failed: number;
  document_id: string;
  errors: ProductImportError[];
};

export async function importOpeningStockAction(
  tenantId: string,
  formData: FormData,
  mapping: OpeningStockColumnMapping,
  fiscalYearId: string,
  warehouseId: string,
  counterpartyAccountId: string,
  dryRun: boolean,
  sheet?: string,
): Promise<ActionResult<OpeningStockResult>> {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) return { status: 'error', message: 'وارد نشده‌اید' };
    formData.set('mapping', JSON.stringify(mapping));
    formData.set('fiscal_year_id', fiscalYearId);
    formData.set('warehouse_id', warehouseId);
    if (counterpartyAccountId) formData.set('counterparty_account_id', counterpartyAccountId);
    formData.set('dry_run', dryRun ? 'true' : 'false');
    if (sheet) formData.set('sheet', sheet);
    const response = await fetch(`${API_URL}/inventory/import/opening-stock`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'X-Tenant-ID': tenantId },
      body: formData,
    });
    const parsed = await readJsonSafe(response);
    if (!parsed.ok) return { status: 'error', message: parsed.message };
    const payload = parsed.payload;
    if (!payload.success) {
      return { status: 'error', message: payload.error?.message ?? 'خطا در بارگذاری موجودی اولیه' };
    }
    return { status: 'success', data: payload.data as OpeningStockResult };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ─── بارگذاری رسید/حواله انبار ────────────────────────────────────

export type WarehouseDocColumnMapping = {
  doc_number?: number;
  date?: number;
  product_code?: number;
  quantity?: number;
  unit_cost?: number;
  description?: number;
};

export type WarehouseDocResult = {
  total_rows: number;
  total_docs: number;
  created: number;
  skipped: number;
  failed: number;
  errors: ProductImportError[];
};

export async function importWarehouseDocsAction(
  tenantId: string,
  formData: FormData,
  mapping: WarehouseDocColumnMapping,
  kind: 'receipt' | 'issue',
  fiscalYearId: string,
  warehouseId: string,
  counterpartyAccountId: string,
  dryRun: boolean,
  sheet?: string,
): Promise<ActionResult<WarehouseDocResult>> {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) return { status: 'error', message: 'وارد نشده‌اید' };
    formData.set('mapping', JSON.stringify(mapping));
    formData.set('kind', kind);
    formData.set('fiscal_year_id', fiscalYearId);
    formData.set('warehouse_id', warehouseId);
    if (counterpartyAccountId) formData.set('counterparty_account_id', counterpartyAccountId);
    formData.set('dry_run', dryRun ? 'true' : 'false');
    if (sheet) formData.set('sheet', sheet);
    const response = await fetch(`${API_URL}/inventory/import/warehouse-docs`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'X-Tenant-ID': tenantId },
      body: formData,
    });
    const parsed = await readJsonSafe(response);
    if (!parsed.ok) return { status: 'error', message: parsed.message };
    const payload = parsed.payload;
    if (!payload.success) {
      return { status: 'error', message: payload.error?.message ?? 'خطا در بارگذاری رسید/حواله' };
    }
    return { status: 'success', data: payload.data as WarehouseDocResult };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
