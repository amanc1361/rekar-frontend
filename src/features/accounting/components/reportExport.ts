'use client';

import { toFa } from '@/lib/utils';

export type ExcelCell = string | number | null | undefined;

export type ExcelTable = {
  title?: string;
  headers: string[];
  rows: ExcelCell[][];
};

export type ExcelExportInput = {
  fileName: string;
  sheetName: string;
  metadata?: Array<[string, ExcelCell]>;
  tables: ExcelTable[];
};

function escapeHtml(value: ExcelCell): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeFileName(value: string): string {
  return value.replace(/[\\/:*?"<>|]/g, '-').trim() || 'گزارش';
}

export function exportPersianExcel(input: ExcelExportInput) {
  const sheetName = input.sheetName.slice(0, 31);
  const metadataRows = input.metadata ?? [];
  const html = `<!DOCTYPE html>
<html dir="rtl" lang="fa">
<head>
  <meta charset="utf-8" />
  <xml>
    <x:ExcelWorkbook xmlns:x="urn:schemas-microsoft-com:office:excel">
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>${escapeHtml(sheetName)}</x:Name>
          <x:WorksheetOptions><x:DisplayRightToLeft /></x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <style>
    body, table { font-family: Tahoma, Arial, sans-serif; direction: rtl; }
    table { border-collapse: collapse; margin-bottom: 18px; }
    th, td { border: 1px solid #d1d5db; padding: 6px 8px; mso-number-format:"\\@"; }
    th { background: #f3f4f6; font-weight: 700; }
    .num { mso-number-format:"0"; text-align: left; direction: ltr; }
    .title { font-size: 16px; font-weight: 700; background: #ffffff; }
    .meta-label { font-weight: 700; background: #fafafa; }
  </style>
</head>
<body>
  <table>
    ${metadataRows.map(([label, value]) => `<tr><td class="meta-label">${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`).join('')}
  </table>
  ${input.tables.map((table) => `
    <table>
      ${table.title ? `<tr><td class="title" colspan="${table.headers.length}">${escapeHtml(table.title)}</td></tr>` : ''}
      <thead><tr>${table.headers.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr></thead>
      <tbody>
        ${table.rows.length === 0
          ? `<tr><td colspan="${table.headers.length}">داده‌ای برای نمایش نیست</td></tr>`
          : table.rows.map((row) => `<tr>${row.map((cell) => {
              const isNumber = typeof cell === 'number';
              return `<td${isNumber ? ' class="num"' : ''}>${escapeHtml(isNumber ? cell : toFa(String(cell ?? '')))}</td>`;
            }).join('')}</tr>`).join('')}
      </tbody>
    </table>
  `).join('')}
</body>
</html>`;

  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeFileName(input.fileName)}.xls`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
