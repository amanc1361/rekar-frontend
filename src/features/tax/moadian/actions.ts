'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed, apiAuthedWithMeta } from '@/lib/auth/session';
import { listQueryString, type ListPage, type ListParams } from '@/lib/list/params';
import type { ActionResult } from '@/features/auth/types';
import type { BatchResult, CatalogImport, CatalogStatus, GeneratedKeyMaterial, InvoiceCatalog, KeyMaterialInput, MoadianPayment, MoadianReport, MoadianSettings, OfficialCatalogSearchResult, OfficialInquiry, OfficialTaxUnit, SettingsAuditEntry, Submission, TaxpayerResult, TestResult, WorkbenchStatus } from './types';

const B = '/tax/moadian';

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listSubmissionsAction(tenantId: string, params: ListParams): Promise<ListPage<Submission> | { error: string }> {
  try {
    const r = await apiAuthedWithMeta<Submission[]>(`${B}/submissions?${listQueryString(params)}`, { tenantId });
    return { items: r.data, total: r.meta?.total ?? r.data.length };
  } catch (e) {
    return { error: getErrorMessage(e) };
  }
}
export async function getSubmissionAction(tenantId: string, id: string) {
  return run(() => apiAuthed<Submission>(`${B}/submissions/${id}`, { tenantId }));
}
/** ارسال فقط موارد انتخاب‌شده (اعتبارسنجی و نتیجه برای هر سند) */
export async function sendSubmissionsAction(tenantId: string, ids: string[], sendRule: 'ordinary' | 'article9' = 'ordinary') {
  return run(() => apiAuthed<BatchResult[]>(`${B}/submissions/send`, { tenantId, method: 'POST', body: { ids, send_rule: sendRule } }));
}
export async function inquireSubmissionsAction(tenantId: string, ids: string[]) {
  return run(() => apiAuthed<BatchResult[]>(`${B}/submissions/inquire`, { tenantId, method: 'POST', body: { ids } }));
}
export async function workbenchStatusAction(tenantId: string, ids: string[]) {
  return run(() => apiAuthed<WorkbenchStatus[]>(`${B}/submissions/workbench-status`, { tenantId, method: 'POST', body: { ids } }));
}
export async function moadianReportAction(tenantId: string, params = '') {
  return run(() => apiAuthed<MoadianReport>(`${B}/reports/summary${params ? `?${params}` : ''}`, { tenantId }));
}
export async function invoiceCatalogAction(tenantId: string) {
  return run(() => apiAuthed<InvoiceCatalog>(`${B}/invoice-catalog`, { tenantId }));
}
export async function officialInquiriesAction(tenantId: string, params = '') {
  return run(() => apiAuthed<OfficialInquiry[]>(`${B}/official-inquiries${params ? `?${params}` : ''}`, { tenantId }));
}
export async function taxpayerAction(tenantId: string, economicCode: string) {
  return run(() => apiAuthed<TaxpayerResult>(`${B}/taxpayer?economic_code=${encodeURIComponent(economicCode)}`, { tenantId }));
}
export async function moadianPaymentsAction(tenantId: string, id: string) {
  return run(() => apiAuthed<MoadianPayment[]>(`${B}/submissions/${id}/payments`, { tenantId }));
}
export async function sendMoadianPaymentAction(tenantId: string, id: string, body: { amount: string; method: string; payment_date: string; terminal_number: string; reference_number: string }) {
  return run(() => apiAuthed<{ status: string; code: string; message: string }>(`${B}/submissions/${id}/payments`, { tenantId, method: 'POST', body }));
}
export async function itemCodesAction(tenantId: string) {
  return run(() => apiAuthed<Record<string, string>>(`${B}/item-codes`, { tenantId }));
}
export async function setItemCodeAction(tenantId: string, itemType: string, itemId: string, code: string) {
  return run(async () => {
    await apiAuthed<unknown>(`${B}/item-codes`, { tenantId, method: 'PUT', body: { item_type: itemType, item_id: itemId, code } });
    return apiAuthed<Record<string, string>>(`${B}/item-codes`, { tenantId });
  });
}
export async function searchOfficialCatalogAction(tenantId: string, q: string, limit = 50, offset = 0) {
  return run(() => apiAuthed<OfficialCatalogSearchResult>(`${B}/catalog/search`, { tenantId, query: { q, limit, offset, paged: 'true' } }));
}
export async function officialTaxUnitsAction(tenantId: string) {
  return run(() => apiAuthed<OfficialTaxUnit[]>(`${B}/official-units`, { tenantId }));
}
export async function catalogStatusAction(tenantId: string) {
  return run(() => apiAuthed<CatalogStatus>(`${B}/catalog/status`, { tenantId }));
}
export async function importOfficialCatalogAction(tenantId: string, form: FormData) {
  return run(() => apiAuthed<CatalogImport>(`${B}/catalog/import`, { tenantId, method: 'POST', body: form }));
}
export async function setProductTaxMappingAction(tenantId: string, body: { item_type: 'goods' | 'service'; item_ids: string[]; item_code: string; unit_name: string; unit_code: string }) {
  return run(() => apiAuthed<{ saved: number }>(`${B}/item-codes/bulk`, { tenantId, method: 'PUT', body }));
}
export async function getMoadianSettingsAction(tenantId: string) {
  return run(() => apiAuthed<MoadianSettings>(`${B}/settings`, { tenantId }));
}
/** کلید خصوصی فقط در ارسال؛ پاسخ هرگز کلید را برنمی‌گرداند */
export async function saveMoadianSettingsAction(tenantId: string, body: { api_version: 'v1' | 'v2'; vat_called: boolean; memory_id: string; economic_code: string; private_key_pem: string; certificate_pem: string; remove_private_key: boolean; remove_certificate: boolean; is_active: boolean }) {
  return run(() => apiAuthed<MoadianSettings>(`${B}/settings`, { tenantId, method: 'PUT', body }));
}
/** خروجی شامل کلید خصوصی فقط در همین پاسخ است و نباید دوباره قابل بازیابی باشد. */
export async function generateMoadianKeyMaterialAction(tenantId: string, body: KeyMaterialInput) {
  return run(() => apiAuthed<GeneratedKeyMaterial>(`${B}/settings/key-material`, { tenantId, method: 'POST', body }));
}
export async function downloadMoadianKeyMaterialAction(tenantId: string) {
  return run(() => apiAuthed<GeneratedKeyMaterial>(`${B}/settings/key-material/download`, { tenantId, method: 'POST' }));
}
export async function getMoadianSettingsAuditAction(tenantId: string) {
  return run(() => apiAuthed<SettingsAuditEntry[]>(`${B}/settings/audit`, { tenantId }));
}
export async function testMoadianConnectionAction(tenantId: string) {
  return run(() => apiAuthed<TestResult>(`${B}/settings/test`, { tenantId, method: 'POST' }));
}
export async function unitCodesAction(tenantId: string) {
  return run(() => apiAuthed<Record<string, string>>(`${B}/unit-codes`, { tenantId }));
}
/** کد واحد اندازه‌گیری سامانه (mu) برای نام واحد — جدول پیوست ۸ دستورالعمل صدور صورتحساب الکترونیکی */
export async function setUnitCodeAction(tenantId: string, unitName: string, code: string) {
  return run(async () => {
    await apiAuthed<unknown>(`${B}/unit-codes`, { tenantId, method: 'PUT', body: { unit_name: unitName, code } });
    return apiAuthed<Record<string, string>>(`${B}/unit-codes`, { tenantId });
  });
}
export async function setLineCodesAction(tenantId: string, body: { item_type: string; item_id: string; item_code: string; unit_name: string; unit_code: string }) {
  return run(async () => {
    await apiAuthed<unknown>(`${B}/line-codes`, { tenantId, method: 'PUT', body });
    const [items, units] = await Promise.all([
      apiAuthed<Record<string, string>>(`${B}/item-codes`, { tenantId }),
      apiAuthed<Record<string, string>>(`${B}/unit-codes`, { tenantId }),
    ]);
    return { items, units };
  });
}
export async function deleteItemCodeAction(tenantId: string, itemType: string, itemId: string) {
  return run(() => apiAuthed<{ deleted: boolean }>(`${B}/item-codes/${encodeURIComponent(itemType)}/${encodeURIComponent(itemId)}`, { tenantId, method: 'DELETE' }));
}
