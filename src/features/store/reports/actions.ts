'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';

export type ReportKind = 'sale' | 'purchase';
export type ReportName = 'by-item' | 'by-party' | 'by-day';

export type ReportRow = {
  key: string; code: string; name: string; unit?: string; line_type?: string;
  quantity: string; count: number; return_count: number; net: string; vat: string; total: string;
};

export type Period = { count: number; total: string; return_count: number; returns: string };
export type StoreDashboard = {
  today: Partial<Record<ReportKind, Period>>; month: Partial<Record<ReportKind, Period>>; open_proformas: number;
  top_items: ReportRow[]; top_parties: ReportRow[];
  recent: { kind: ReportKind; id: string; number: number; date: string; party_name: string; final_amount: string }[];
};

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function storeReportAction(tenantId: string, report: ReportName, kind: ReportKind, from: string, to: string) {
  return run(() => apiAuthed<ReportRow[]>(`/store/reports/${report}`, { tenantId, query: { kind, from, to } }));
}

export async function storeDashboardAction(tenantId: string, today: string, monthStart: string) {
  return run(() => apiAuthed<StoreDashboard>('/store/dashboard', { tenantId, query: { today, month_start: monthStart } }));
}
