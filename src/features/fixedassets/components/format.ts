// قالب‌بندی مشترک سرور و کلاینت (بدون 'use client' تا کامپوننت‌های سرور هم صدا بزنند)

import { formatNumber } from '@/lib/utils';

export function money(v: string | number | null | undefined): string {
  const n = Number(v ?? 0);
  if (!Number.isFinite(n) || n === 0) return '۰';
  return n < 0 ? `(${formatNumber(Math.abs(n))})` : formatNumber(n);
}

/** تاریخ ورودی شمسی (ISO روز) ← قالب تاریخ‌وزمان API */
export function apiDate(iso: string): string | undefined {
  return iso ? `${iso.slice(0, 10)}T00:00:00Z` : undefined;
}

/** امروز به ISO روز */
export function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
