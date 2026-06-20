'use client';

import { useState } from 'react';
import { Download, FileSpreadsheet } from 'lucide-react';
import { Button } from '@/components/ui';

/**
 * مقدار سلول CSV — رشته، عدد، یا null/undefined
 */
export type CSVValue = string | number | null | undefined;

export type CSVRow = CSVValue[];

export type CSVExportConfig = {
  /** نام فایل بدون پسوند */
  filename: string;
  /** سرستون‌ها */
  headers: string[];
  /** ردیف‌های داده */
  rows: CSVRow[];
  /** ردیف‌های جمع نهایی (اختیاری) */
  totals?: CSVRow[];
};

/**
 * escape یک سلول CSV طبق RFC 4180
 * - اگر شامل کاما، نقل‌قول، یا newline باشد، در نقل‌قول قرار می‌گیرد
 * - نقل‌قول‌های داخلی دو‌برابر می‌شوند
 */
function escapeCell(v: CSVValue): string {
  if (v === null || v === undefined) return '';
  const s = String(v);
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function rowsToCSV(rows: CSVRow[]): string {
  return rows.map((row) => row.map(escapeCell).join(',')).join('\r\n');
}

/**
 * تولید فایل CSV و دانلود در مرورگر.
 * - UTF-8 BOM اضافه می‌شود تا Excel کاراکترهای فارسی را درست نمایش دهد
 */
export function downloadCSV(cfg: CSVExportConfig) {
  const allRows: CSVRow[] = [cfg.headers, ...cfg.rows, ...(cfg.totals ?? [])];
  const csv = rowsToCSV(allRows);
  // BOM برای Excel
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = url;
  link.download = `${cfg.filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * دکمه‌ی استاندارد خروجی اکسل برای صفحات گزارش
 */
export function ExportButton({
  filename,
  headers,
  rows,
  totals,
  label = 'خروجی اکسل',
  disabled,
}: CSVExportConfig & { label?: string; disabled?: boolean }) {
  const [pending, setPending] = useState(false);

  function handleClick() {
    if (rows.length === 0) return;
    setPending(true);
    try {
      downloadCSV({ filename, headers, rows, totals });
    } finally {
      setTimeout(() => setPending(false), 300);
    }
  }

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleClick}
      disabled={disabled || rows.length === 0 || pending}
      iconStart={<FileSpreadsheet size={14} />}
      title={rows.length === 0 ? 'داده‌ای برای خروجی وجود ندارد' : ''}
    >
      {label}
    </Button>
  );
}
