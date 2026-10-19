'use client';

// گزارش دفاتر تجاری: ردیف‌های اسناد حسابداری در بازه‌ی تاریخ (همان دفتر روزنامه)؛ خروجی Excel دقیقاً بر قالب اداره‌ی مالیات
import { useState, useTransition } from 'react';
import { ChevronLeft, ChevronRight, FileSpreadsheet } from 'lucide-react';
import { Button, Card, CardContent, FormField } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali, isoToJalali, jalaliToIso, todayIsoDate } from '@/lib/utils/jalali';
import { commercialBooksAction, commercialBooksExcelAction, type BooksPage, type BooksQuery } from './actions';

const PAGE = 100;

function jalaliMonthStart() {
  const j = isoToJalali(todayIsoDate());
  return j ? jalaliToIso({ ...j, day: 1 }) : todayIsoDate();
}

function download(data: string, filename: string) {
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function CommercialBooks({ tenantId }: { tenantId: string }) {
  const [draft, setDraft] = useState<BooksQuery>(() => ({ from: jalaliMonthStart(), to: todayIsoDate(), include_temp: false }));
  const [applied, setApplied] = useState<BooksQuery | null>(null);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<BooksPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [excelPending, startExcel] = useTransition();

  const load = (q: BooksQuery, p: number) => start(async () => {
    setError(null);
    const r = await commercialBooksAction(tenantId, q, p, PAGE);
    if (r.status === 'error') return setError(r.message);
    setApplied(q);
    setPage(p);
    setData(r.data);
  });
  const excel = () => applied && startExcel(async () => {
    setError(null);
    const r = await commercialBooksExcelAction(tenantId, applied);
    if (r.status === 'error') return setError(r.message);
    download(r.data.data, r.data.filename);
  });
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1;
  const invalid = !draft.from || !draft.to || draft.to < draft.from;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-lg border border-[var(--border-primary)] p-3 md:grid-cols-4">
        <FormField label="از تاریخ" htmlFor="cb_from" required><JalaliDateInput id="cb_from" value={draft.from} onChange={(v) => setDraft((d) => ({ ...d, from: v }))} /></FormField>
        <FormField label="تا تاریخ" htmlFor="cb_to" required><JalaliDateInput id="cb_to" value={draft.to} onChange={(v) => setDraft((d) => ({ ...d, to: v }))} /></FormField>
        <label className="flex items-end gap-2 pb-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-[var(--brand-primary)]" checked={draft.include_temp}
            onChange={(e) => setDraft((d) => ({ ...d, include_temp: e.target.checked }))} />
          شامل اسناد موقت
        </label>
        <div className="flex items-end gap-2">
          <Button variant="primary" className="flex-1" onClick={() => load(draft, 1)} loading={pending} disabled={invalid}>نمایش گزارش</Button>
          {applied && <Button variant="outline" iconStart={<FileSpreadsheet size={14} />} onClick={excel} loading={excelPending}>Excel</Button>}
        </div>
      </div>
      {error && <p className="text-sm text-[var(--text-danger)]">{error}</p>}
      {data && applied && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <div>
                از {formatIsoJalali(applied.from)} تا {formatIsoJalali(applied.to)} — {applied.include_temp ? 'اسناد دائم و موقت' : 'فقط اسناد دائم'}
              </div>
              <div className="flex gap-4 tabular-nums">
                <span>{toFa(data.documents)} سند، {toFa(data.total)} ردیف</span>
                <span>جمع بدهکار: {formatNumber(data.total_debit)}</span>
                <span>جمع بستانکار: {formatNumber(data.total_credit)}</span>
              </div>
            </div>
            {data.total === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--text-tertiary)]">در این بازه سندی نیست</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs text-[var(--text-tertiary)]">
                    <tr>
                      {['ردیف', 'تاریخ', 'ش. سند', 'کد حساب کل', 'عنوان حساب کل', 'کد حساب معین', 'عنوان حساب معین', 'شرح', 'مبلغ بدهکار (ریال)', 'مبلغ بستانکار (ریال)'].map((h) => (
                        <th key={h} className="whitespace-nowrap px-2 pb-2 text-right font-medium">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.map((r, i) => (
                      <tr key={`${r.document_number}-${r.line_no}-${i}`} className="border-t border-[var(--border-secondary)]">
                        <td className="px-2 py-1.5 tabular-nums">{toFa((page - 1) * PAGE + i + 1)}</td>
                        <td className="px-2 py-1.5 whitespace-nowrap">{formatIsoJalali(r.date.slice(0, 10))}</td>
                        <td className="px-2 py-1.5 tabular-nums">{toFa(r.document_number)}</td>
                        <td className="px-2 py-1.5 tabular-nums">{toFa(r.kol_code)}</td>
                        <td className="px-2 py-1.5">{r.kol_name}</td>
                        <td className="px-2 py-1.5 tabular-nums">{toFa(r.moen_code)}</td>
                        <td className="px-2 py-1.5">{r.moen_name}</td>
                        <td className="px-2 py-1.5">{r.description}</td>
                        <td className="px-2 py-1.5 text-left tabular-nums">{Number(r.debit) ? formatNumber(r.debit) : ''}</td>
                        <td className="px-2 py-1.5 text-left tabular-nums">{Number(r.credit) ? formatNumber(r.credit) : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {pages > 1 && (
              <div className="flex items-center justify-center gap-3 text-sm">
                <Button size="sm" variant="ghost" iconStart={<ChevronRight size={14} />} disabled={page <= 1 || pending} onClick={() => load(applied, page - 1)}>قبلی</Button>
                <span className="tabular-nums">صفحه {toFa(page)} از {toFa(pages)}</span>
                <Button size="sm" variant="ghost" iconEnd={<ChevronLeft size={14} />} disabled={page >= pages || pending} onClick={() => load(applied, page + 1)}>بعدی</Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
