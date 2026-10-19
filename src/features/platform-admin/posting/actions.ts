'use server';

import { revalidatePath } from 'next/cache';
import { adminFetch } from '../api';
import { getAdminToken } from '../actions';
import type {
  ContractField, DefaultChart, DocumentTypeDetail, PostingDocumentType, PostingField,
  TemplateLine, TemplateLineInput, ValidationIssue,
} from './types';

// ── قالب‌های ثبت سند حسابداری: actionهای مدیر پلتفرم ─────────────────

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };
const BASE = '/platform-admin/accounting-posting';
const PAGE = '/platform-admin/accounting-posting';

async function call<T>(path: string, options: Parameters<typeof adminFetch>[2] = {}, revalidate?: string): Promise<R<T>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const data = await adminFetch<T>(BASE + path, token, options);
    if (revalidate) revalidatePath(revalidate, 'page');
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا در ارتباط با سرور' };
  }
}

export async function listPostingFieldsAction(): Promise<R<PostingField[]>> {
  return call('/fields');
}

export async function savePostingFieldAction(
  id: string | null,
  body: { key: string; field_type: string; title: string; description: string; is_active: boolean },
): Promise<R<PostingField>> {
  return id ? call(`/fields/${id}`, { method: 'PUT', body }, PAGE) : call('/fields', { method: 'POST', body }, PAGE);
}

export async function deletePostingFieldAction(id: string): Promise<R<unknown>> {
  return call(`/fields/${id}`, { method: 'DELETE' }, PAGE);
}

export async function listDocumentTypesAction(): Promise<R<PostingDocumentType[]>> {
  return call('/document-types');
}

export async function getDocumentTypeAction(id: string): Promise<R<DocumentTypeDetail>> {
  return call(`/document-types/${id}`);
}

export async function saveDocumentTypeAction(
  id: string | null,
  body: { code: string; title: string; description_template: string },
): Promise<R<PostingDocumentType>> {
  return id
    ? call(`/document-types/${id}`, { method: 'PUT', body }, `${PAGE}/${id}`)
    : call('/document-types', { method: 'POST', body }, PAGE);
}

export async function deleteDocumentTypeAction(id: string): Promise<R<unknown>> {
  return call(`/document-types/${id}`, { method: 'DELETE' }, PAGE);
}

export async function saveContractAction(
  id: string,
  fields: Pick<ContractField, 'field_id' | 'is_required' | 'sequence'>[],
): Promise<R<unknown>> {
  return call(`/document-types/${id}/contract`, { method: 'PUT', body: { fields } }, `${PAGE}/${id}`);
}

export async function saveTemplateLineAction(
  docId: string,
  lineId: string | null,
  body: TemplateLineInput,
): Promise<R<TemplateLine>> {
  return lineId
    ? call(`/lines/${lineId}`, { method: 'PUT', body }, `${PAGE}/${docId}`)
    : call(`/document-types/${docId}/lines`, { method: 'POST', body }, `${PAGE}/${docId}`);
}

export async function deleteTemplateLineAction(docId: string, lineId: string): Promise<R<unknown>> {
  return call(`/lines/${lineId}`, { method: 'DELETE' }, `${PAGE}/${docId}`);
}

export async function validateDocumentTypeAction(id: string): Promise<R<{ valid: boolean; issues: ValidationIssue[] }>> {
  return call(`/document-types/${id}/validate`, { method: 'POST' });
}

/**
 * فعال‌سازی: اول اعتبارسنجی (که ایرادها را به‌صورت داده برمی‌گرداند)، بعد
 * فعال‌سازی — تا UI فهرست کامل ایرادها را نشان دهد، نه فقط یک پیام کلی.
 */
export async function activateDocumentTypeAction(
  id: string,
): Promise<R<{ activated: boolean; issues: ValidationIssue[] }>> {
  const v = await validateDocumentTypeAction(id);
  if (v.status === 'error') return v;
  if (!v.data.valid) return { status: 'success', data: { activated: false, issues: v.data.issues } };
  const a = await call<unknown>(`/document-types/${id}/activate`, { method: 'POST' }, `${PAGE}/${id}`);
  if (a.status === 'error') return a;
  revalidatePath(PAGE, 'page');
  return { status: 'success', data: { activated: true, issues: [] } };
}

export async function deactivateDocumentTypeAction(id: string): Promise<R<unknown>> {
  const r = await call<unknown>(`/document-types/${id}/deactivate`, { method: 'POST' }, `${PAGE}/${id}`);
  if (r.status === 'success') revalidatePath(PAGE, 'page');
  return r;
}

export async function defaultChartAction(): Promise<R<DefaultChart>> {
  return call('/default-chart');
}

/** خروجی فقط‌خواندنی و کلیدمحور تعریف‌ها (فیلد، نوع سند، قرارداد، ردیف قالب، نگاشت انبار) — فایل JSON */
export async function exportPostingConfigAction(): Promise<R<string>> {
  const token = await getAdminToken();
  if (!token) return { status: 'error', message: 'وارد نشده‌اید' };
  try {
    const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';
    const res = await fetch(`${api}${BASE}/export`, { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' });
    const text = await res.text();
    if (!res.ok) {
      try {
        return { status: 'error', message: (JSON.parse(text) as { error?: { message?: string } }).error?.message ?? `خطای ${res.status}` };
      } catch {
        return { status: 'error', message: `خطای ${res.status}` };
      }
    }
    return { status: 'success', data: text };
  } catch (e) {
    return { status: 'error', message: e instanceof Error ? e.message : 'خطا در ارتباط با سرور' };
  }
}
