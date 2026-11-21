'use client';
import { useEffect, useState } from 'react';
import { Alert, Button, Input } from '@/components/ui';
import { jalaliToIso, parseJalaliInput, toEnglishDigits } from '@/lib/utils/jalali';
import { numeric, purchaseHeader, readPurchaseDocument, type ImportRow } from './purchaseDocument';
import { PdfPreview } from './InvoiceAttachmentPreview';

export type PurchaseImportDraft = {
  rows: ImportRow[];
  total: string;
  vat?: string;
  number: string;
  date: string;
  supplier: string;
  file: File;
};
export function PurchaseImport({
  onApply,
  onReview,
  applied,
}: {
  onApply: (draft: PurchaseImportDraft) => void;
  onReview: (open: boolean) => void;
  applied: boolean;
}) {
  const [source, setSource] = useState<File | null>(null),
    [preview, setPreview] = useState(''),
    [pdf, setPdf] = useState<ArrayBuffer | null>(null);
  const [rows, setRows] = useState<ImportRow[]>([]),
    [raw, setRaw] = useState(''),
    [status, setStatus] = useState(''),
    [error, setError] = useState('');
  const [total, setTotal] = useState(''),
    [vat, setVat] = useState(''),
    [currency, setCurrency] = useState(''),
    [number, setNumber] = useState(''),
    [date, setDate] = useState(''),
    [supplier, setSupplier] = useState('');
  useEffect(() => {
    if (!source) return;
    let active = true;
    const url = URL.createObjectURL(source);
    setPreview(url);
    if (/\.pdf$/i.test(source.name))
      void source.arrayBuffer().then((data) => {
        if (active) setPdf(data);
      });
    return () => {
      active = false;
      URL.revokeObjectURL(url);
    };
  }, [source]);
  async function read(file: File) {
    setError('');
    if (file.size > 10 * 1024 * 1024 || !/\.(pdf|jpe?g|png|webp)$/i.test(file.name)) {
      setError('عکس یا PDF تا ۱۰ مگابایت انتخاب کنید.');
      return;
    }
    setSource(file);
    setPdf(null);
    setRaw('');
    setRows([]);
    setStatus('آماده‌سازی فایل…');
    onReview(true);
    setTotal('');
    setVat('');
    setCurrency('');
    setDate('');
    setNumber('');
    setSupplier('');
    try {
      const result = await readPurchaseDocument(file, setStatus);
      setRows(result.rows);
      setRaw(result.text);
      const header = purchaseHeader(result.text, result.supplier);
      setNumber(header.number);
      setDate(header.date);
      setSupplier(header.supplier);
      setTotal(header.total);
      setVat(header.vat);
      setCurrency(header.currency);
      if (!result.rows.length) setError('ردیف قابل تشخیص پیدا نشد. ردیف‌ها را از روی اصل سند اضافه کنید.');
    } catch {
      setError('خواندن فایل کامل نشد. می‌توانید از روی اصل سند ردیف اضافه کنید یا فایل دیگری انتخاب کنید.');
    } finally {
      setStatus('');
    }
  }
  const edit = (i: number, patch: Partial<ImportRow>) =>
    setRows((old) => old.map((row, j) => (j === i ? { ...row, ...patch } : row)));
  function apply() {
    if (!source) return;
    const selected = rows.filter((r) => r.selected),
      factor = currency === 'toman' ? 10n : 1n;
    const money = (s: string) => {
      const [whole, fraction = ''] = numeric(s).split('.');
      if (!/^\d{1,18}$/.test(whole) || fraction.length > 4) return '';
      const scale = 10n ** BigInt(fraction.length);
      const scaled = BigInt(whole + fraction) * factor;
      return scaled % scale === 0n ? (scaled / scale).toString() : '';
    };
    const parsedDate = date ? parseJalaliInput(toEnglishDigits(date)) : null;
    if (date && !parsedDate) {
      setError('تاریخ شمسی را بررسی کنید.');
      return;
    }
    if (!currency || !money(total) || !selected.length) {
      setError('واحد پول، جمع نهایی سند و دست‌کم یک ردیف را مشخص کنید.');
      return;
    }
    if (
      selected.some(
        (r) =>
          !r.name.trim() ||
          !Number(numeric(r.quantity)) ||
          !money(r.price) ||
          (r.discount && !money(r.discount)) ||
          (r.taxCode && !/^\d{13}$/.test(toEnglishDigits(r.taxCode))),
      )
    ) {
      setError('نام، تعداد، فی، تخفیف و شناسه اختیاری ۱۳ رقمی ردیف‌های انتخابی را بررسی کنید.');
      return;
    }
    onApply({
      file: source,
      total: money(total),
      vat: money(vat),
      date: parsedDate ? jalaliToIso(parsedDate) : '',
      number,
      supplier,
      rows: selected.map((r) => ({
        ...r,
        quantity: numeric(r.quantity),
        price: money(r.price),
        discount: money(r.discount),
        vatAmount: r.vatAmount ? money(r.vatAmount) : undefined,
        taxCode: toEnglishDigits(r.taxCode),
      })),
    });
    onReview(false);
    setError('');
  }
  return (
    <section
      className="space-y-3 rounded-xl border p-3 text-sm"
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
      }}
    >
      {!applied && (
        <label>
          خواندن فاکتور خرید از عکس یا PDF{' '}
          <input
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,.webp"
            disabled={!!status}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void read(f);
              e.target.value = '';
            }}
          />
        </label>
      )}
      {status && <p role="status">{status}</p>}
      {error && <Alert variant="danger">{error}</Alert>}
      {source && (
        <details open={!applied}>
          <summary>اصل فاکتور — {source.name}</summary>
          {pdf ? (
            <PdfPreview data={pdf} />
          ) : (
            preview &&
            !/\.pdf$/i.test(source.name) && (
              <img src={preview} alt="اصل فاکتور خرید" className="max-h-96 object-contain" />
            )
          )}
          {raw && (
            <details>
              <summary>متن خوانده‌شده</summary>
              <div dir="rtl" className="whitespace-pre-wrap break-words text-start leading-7">
                {raw}
              </div>
            </details>
          )}
        </details>
      )}
      {source && !applied && !status && (
        <>
          <div className="grid gap-2 sm:grid-cols-3">
            <label>
              فروشنده
              <Input value={supplier} onChange={(e) => setSupplier(e.target.value)} />
            </label>
            <label>
              شماره فاکتور فروشنده
              <Input value={number} onChange={(e) => setNumber(e.target.value)} />
            </label>
            <label>
              تاریخ فاکتور (شمسی)
              <Input value={date} onChange={(e) => setDate(e.target.value)} />
            </label>
            <label>
              واحد پول سند{' '}
              <select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="">انتخاب کنید</option>
                <option value="rial">ریال</option>
                <option value="toman">تومان</option>
              </select>
            </label>
            <label>
              جمع نهایی روی اصل سند
              <Input value={total} onChange={(e) => setTotal(e.target.value)} />
            </label>
          </div>
          {vat && <p>مالیات خوانده‌شده از جمع سند: {vat}</p>}
          {rows.map((r, i) => (
            <div key={i} className="space-y-1 border-t py-2">
              <label>
                <input
                  type="checkbox"
                  checked={r.selected}
                  onChange={(e) => edit(i, { selected: e.target.checked })}
                />{' '}
                صفحه {r.page} — {r.evidence}
                {r.vatAmount && <span> · مالیات روی ردیف {r.vatAmount}</span>}
                {r.warning && <strong className="block">{r.warning}</strong>}
              </label>
              {r.selected && (
                <div className="grid gap-1 sm:grid-cols-5">
                  {(
                    [
                      ['name', 'شرح'],
                      ['quantity', 'تعداد'],
                      ['price', 'فی'],
                      ['discount', 'مبلغ تخفیف'],
                      ['taxCode', 'شناسه کالا/خدمت'],
                    ] as const
                  ).map(([field, label]) => (
                    <label key={field}>
                      {label}
                      <Input
                        dir={field === 'name' ? 'rtl' : 'ltr'}
                        value={r[field]}
                        onChange={(e) => edit(i, { [field]: e.target.value })}
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() =>
                setRows((old) => [
                  ...old,
                  {
                    page: 1,
                    evidence: 'ردیف دستی',
                    selected: true,
                    name: '',
                    quantity: '',
                    price: '',
                    discount: '',
                    taxCode: '',
                  },
                ])
              }
            >
              افزودن ردیف
            </Button>
            <Button type="button" onClick={apply}>
              انتقال ردیف‌های انتخابی به فرم خرید
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setSource(null);
                setError('');
                onReview(false);
              }}
            >
              انصراف
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
