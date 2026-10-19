'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import { getAccessToken } from '@/lib/auth/cookies';
import type { ActionResult } from '@/features/auth/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://rekar.runflare.run/api/v1';

export type BookRow = {
  date: string; document_number: number; line_no: number; kol_code: string; kol_name: string;
  moen_code: string; moen_name: string; description: string; debit: string; credit: string;
};
export type BooksPage = { rows: BookRow[]; total: number; documents: number; total_debit: string; total_credit: string };
export type BooksQuery = { from: string; to: string; include_temp: boolean };

const qs = (q: BooksQuery, extra: Record<string, string> = {}) =>
  new URLSearchParams({ from: q.from, to: q.to, include_temp: String(q.include_temp), ...extra }).toString();

/** گزارش دفاتر تجاری — ردیف‌های اسناد در بازه‌ی تاریخ (صفحه‌بندی‌شده) */
export async function commercialBooksAction(tenantId: string, q: BooksQuery, page: number, pageSize: number): Promise<ActionResult<BooksPage>> {
  try {
    return { status: 'success', data: await apiAuthed<BooksPage>(`/tax/commercial-books?${qs(q, { page: String(page), page_size: String(pageSize) })}`, { tenantId }) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** Excel بر قالب اداره‌ی مالیات (فایل از سرور؛ همه‌ی ردیف‌های بازه) */
export async function commercialBooksExcelAction(tenantId: string, q: BooksQuery): Promise<ActionResult<{ data: string; filename: string }>> {
  try {
    const token = await getAccessToken();
    const res = await fetch(`${API_URL}/tax/commercial-books?${qs(q, { format: 'xlsx' })}`, { headers: { Authorization: `Bearer ${token}`, 'X-Tenant-ID': tenantId } });
    if (!res.ok) {
      const p = await res.json().catch(() => null);
      return { status: 'error', message: p?.error?.message ?? 'تهیه‌ی خروجی Excel ناموفق بود' };
    }
    const filename = /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'commercial-books.xlsx';
    return { status: 'success', data: { data: Buffer.from(await res.arrayBuffer()).toString('base64'), filename } };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
