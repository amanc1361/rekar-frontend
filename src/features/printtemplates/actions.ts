'use server';

import { getAccessToken } from '@/lib/auth/cookies';
import { apiFetch, getErrorMessage } from '@/lib/api';
import type { DocType, Paper, PrintTemplate, TemplateConfig, VariantAttributeChoice } from './types';

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };

async function run<T>(tenantId: string, fn: (a: { accessToken: string; tenantId: string }) => Promise<T>): Promise<R<T>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    return { status: 'success', data: await fn({ accessToken, tenantId }) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export type TemplateInput = { doc_type: DocType; paper: Paper; name: string; config: TemplateConfig };

export const listTemplatesAction = async (tenantId: string, docType?: DocType) =>
  run(tenantId, (a) => apiFetch<PrintTemplate[]>('/print-templates', { ...a, query: docType ? { doc_type: docType } : undefined }));
export const getTemplateAction = async (tenantId: string, id: string) => run(tenantId, (a) => apiFetch<PrintTemplate>(`/print-templates/${id}`, a));
export const createTemplateAction = async (tenantId: string, body: TemplateInput) =>
  run(tenantId, (a) => apiFetch<PrintTemplate>('/print-templates', { ...a, method: 'POST', body }));
export const updateTemplateAction = async (tenantId: string, id: string, body: TemplateInput) =>
  run(tenantId, (a) => apiFetch<PrintTemplate>(`/print-templates/${id}`, { ...a, method: 'PUT', body }));
export const setDefaultTemplateAction = async (tenantId: string, id: string) =>
  run(tenantId, (a) => apiFetch<void>(`/print-templates/${id}/default`, { ...a, method: 'POST' }));
export const deleteTemplateAction = async (tenantId: string, id: string) =>
  run(tenantId, (a) => apiFetch<void>(`/print-templates/${id}`, { ...a, method: 'DELETE' }));

export const listVariantAttributesAction = async (tenantId: string) =>
  run(tenantId, (a) => apiFetch<VariantAttributeChoice[]>('/print-templates/variant-attributes', a));
