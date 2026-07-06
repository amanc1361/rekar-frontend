'use server';

import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';

/**
 * پاسخ را امن می‌خواند: اگر سرور به‌جای JSON یک صفحه‌ی HTML (۴۰۴/۵۰۲/ریدایرکت)
 * برگرداند، به‌جای خطای مبهم «Unexpected token '<'» یک پیام واضح می‌دهد.
 */
async function readJsonSafe(response: Response): Promise<{ ok: true; payload: any } | { ok: false; message: string }> {
  const text = await response.text();
  const ct = response.headers.get('content-type') ?? '';
  if (!ct.includes('application/json') && text.trim().startsWith('<')) {
    // پاسخ HTML است نه JSON — یعنی درخواست به API نرسیده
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

export type ImportRowError = { code: string; title: string; message: string };

export type ImportResult = {
  total_rows: number;
  created: number;
  skipped: number;
  failed: number;
  errors: ImportRowError[];
};

export type InspectResult = {
  sheets: string[];
  headers: string[];
  sample_rows: string[][];
  total_rows: number;
  suggested: Record<string, number>;
};

export type ColumnMapping = {
  fullcode?: number;
  title?: number;
  type?: number;
  parentfullcode?: number;
  balancetype?: number;
};

export type VoucherColumnMapping = {
  voucher_number?: number;
  date?: number;
  description?: number;
  account_code?: number;
  line_desc?: number;
  debit?: number;
  credit?: number;
};

export type VoucherImportResult = {
  total_vouchers: number;
  total_rows: number;
  created: number;
  skipped: number;
  failed: number;
  errors: ImportRowError[];
  import_batch_id?: string;
};

export type ImportBatchSummary = {
  batch_id: string;
  fiscal_year_id: string;
  created_at: string;
  total: number;
  draft: number;
  temp: number;
  final: number;
  voided: number;
  min_document_number: number;
  max_document_number: number;
};

export type FloatingSubColumnMapping = {
  code?: number;
  name?: number;
  description?: number;
};

export type FloatingSubImportResult = {
  total_rows: number;
  created: number;
  skipped: number;
  failed: number;
  errors: ImportRowError[];
};

export type DimensionTypeOption = { id: string; code: string; name: string };

type ActionResult<T> =
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';

/** بررسی فایل: هدرها و ردیف‌های نمونه را برمی‌گرداند */
export async function inspectImportFileAction(
  tenantId: string,
  formData: FormData,
): Promise<ActionResult<InspectResult>> {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) return { status: 'error', message: 'وارد نشده‌اید' };

    const response = await fetch(`${API_URL}/accounting/import/inspect`, {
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
    return { status: 'success', data: payload.data as InspectResult };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** بارگذاری سرفصل‌ها با نگاشت ستونی که کاربر تعیین کرده */
export async function importAccountsAction(
  tenantId: string,
  formData: FormData,
  mapping: ColumnMapping,
  dryRun: boolean,
  sheet?: string,
): Promise<ActionResult<ImportResult>> {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) return { status: 'error', message: 'وارد نشده‌اید' };

    formData.set('mapping', JSON.stringify(mapping));
    formData.set('dry_run', dryRun ? 'true' : 'false');
    if (sheet) formData.set('sheet', sheet);

    const response = await fetch(`${API_URL}/accounting/import/accounts`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'X-Tenant-ID': tenantId },
      body: formData,
    });
    const parsed = await readJsonSafe(response);
    if (!parsed.ok) return { status: 'error', message: parsed.message };
    const payload = parsed.payload;
    if (!payload.success) {
      return { status: 'error', message: payload.error?.message ?? 'خطا در بارگذاری' };
    }
    return { status: 'success', data: payload.data as ImportResult };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** بارگذاری اسناد با نگاشت ستون + دوره مالی */
export async function importVouchersAction(
  tenantId: string,
  formData: FormData,
  mapping: VoucherColumnMapping,
  fiscalYearId: string,
  dryRun: boolean,
  sheet?: string,
  targetStatus?: 'draft' | 'temp' | 'final',
): Promise<ActionResult<VoucherImportResult>> {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) return { status: 'error', message: 'وارد نشده‌اید' };

    formData.set('mapping', JSON.stringify(mapping));
    formData.set('fiscal_year_id', fiscalYearId);
    formData.set('dry_run', dryRun ? 'true' : 'false');
    if (sheet) formData.set('sheet', sheet);
    if (targetStatus) formData.set('target_status', targetStatus);

    const response = await fetch(`${API_URL}/accounting/import/vouchers`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'X-Tenant-ID': tenantId },
      body: formData,
    });
    const parsed = await readJsonSafe(response);
    if (!parsed.ok) return { status: 'error', message: parsed.message };
    const payload = parsed.payload;
    if (!payload.success) {
      return { status: 'error', message: payload.error?.message ?? 'خطا در بارگذاری اسناد' };
    }
    return { status: 'success', data: payload.data as VoucherImportResult };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** لیست دسته‌های بارگذاری اسناد (برای حذف گروهی یک بارگذاری) */
export async function listImportBatchesAction(
  tenantId: string,
  fiscalYearId?: string,
): Promise<ActionResult<ImportBatchSummary[]>> {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) return { status: 'error', message: 'وارد نشده‌اید' };

    const qs = fiscalYearId ? `?fiscal_year_id=${encodeURIComponent(fiscalYearId)}` : '';
    const response = await fetch(`${API_URL}/accounting/import/batches${qs}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}`, 'X-Tenant-ID': tenantId },
    });
    const parsed = await readJsonSafe(response);
    if (!parsed.ok) return { status: 'error', message: parsed.message };
    const payload = parsed.payload;
    if (!payload.success) {
      return { status: 'error', message: payload.error?.message ?? 'خطا در دریافت لیست بارگذاری‌ها' };
    }
    return { status: 'success', data: (payload.data.batches ?? []) as ImportBatchSummary[] };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** حذف گروهی سندهای یک دسته‌ی بارگذاری (draft/temp نرم‌حذف می‌شوند؛ نهایی‌ها می‌مانند) */
export async function deleteImportBatchAction(
  tenantId: string,
  batchId: string,
): Promise<ActionResult<{ deleted: number; skipped_final: number }>> {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) return { status: 'error', message: 'وارد نشده‌اید' };

    const response = await fetch(`${API_URL}/accounting/import/batches/${encodeURIComponent(batchId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}`, 'X-Tenant-ID': tenantId },
    });
    const parsed = await readJsonSafe(response);
    if (!parsed.ok) return { status: 'error', message: parsed.message };
    const payload = parsed.payload;
    if (!payload.success) {
      return { status: 'error', message: payload.error?.message ?? 'خطا در حذف بارگذاری' };
    }
    return { status: 'success', data: payload.data as { deleted: number; skipped_final: number } };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** لیست نوع‌های تفصیلی (مشتری/تامین‌کننده/...) */
export async function listDimensionTypesAction(
  tenantId: string,
): Promise<ActionResult<DimensionTypeOption[]>> {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) return { status: 'error', message: 'وارد نشده‌اید' };
    const response = await fetch(`${API_URL}/accounting/import/dimension-types`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}`, 'X-Tenant-ID': tenantId },
    });
    const parsed = await readJsonSafe(response);
    if (!parsed.ok) return { status: 'error', message: parsed.message };
    const payload = parsed.payload;
    if (!payload.success) {
      return { status: 'error', message: payload.error?.message ?? 'خطا' };
    }
    return { status: 'success', data: payload.data.dimension_types as DimensionTypeOption[] };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** بارگذاری طرف‌حساب‌ها (تفصیلی شناور) */
export async function importFloatingSubsAction(
  tenantId: string,
  formData: FormData,
  mapping: FloatingSubColumnMapping,
  dimensionTypeId: string,
  dryRun: boolean,
  sheet?: string,
): Promise<ActionResult<FloatingSubImportResult>> {
  try {
    const accessToken = await getAccessToken();
    if (!accessToken) return { status: 'error', message: 'وارد نشده‌اید' };
    formData.set('mapping', JSON.stringify(mapping));
    formData.set('dimension_type_id', dimensionTypeId);
    formData.set('dry_run', dryRun ? 'true' : 'false');
    if (sheet) formData.set('sheet', sheet);
    const response = await fetch(`${API_URL}/accounting/import/floating-subs`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'X-Tenant-ID': tenantId },
      body: formData,
    });
    const parsed = await readJsonSafe(response);
    if (!parsed.ok) return { status: 'error', message: parsed.message };
    const payload = parsed.payload;
    if (!payload.success) {
      return { status: 'error', message: payload.error?.message ?? 'خطا در بارگذاری طرف‌حساب‌ها' };
    }
    return { status: 'success', data: payload.data as FloatingSubImportResult };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
