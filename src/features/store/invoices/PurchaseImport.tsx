'use client';
import { useEffect, useState } from 'react';
import { Alert, Button, Input } from '@/components/ui';
import { jalaliToIso, parseJalaliInput, toEnglishDigits } from '@/lib/utils/jalali';
import {
  numeric,
  purchaseHeader,
  readPurchaseDocument,
  type ImportRow,
  type SourceCell,
} from './purchaseDocument';
import type { GoodsItem } from './types';
import { ImportGoodsPicker } from './ImportGoodsPicker';
import { PdfPreview } from './InvoiceAttachmentPreview';

export type PurchaseImportDraft = {
  rows: (ImportRow & { goods?: GoodsItem; unitId?: string })[];
  total: string;
  vat?: string;
  number: string;
  date: string;
  supplier: string;
  file: File;
};
const fields = [
  ['name', 'نام کالا'],
  ['quantity', 'تعداد'],
  ['price', 'فی'],
  ['discount', 'مبلغ تخفیف'],
  ['vatAmount', 'مالیات ردیف'],
  ['lineTotal', 'مبلغ ردیف روی سند'],
  ['taxCode', 'شناسه کالا/خدمت'],
  ['unitName', 'واحد روی سند'],
  ['supplierCode', 'کد کالای فروشنده'],
] as const;
type Field = (typeof fields)[number][0];

export function PurchaseImport({
  tenantId,
  defaultVatRate,
  onApply,
  onReview,
  applied,
}: {
  tenantId: string;
  defaultVatRate: string;
  onApply: (draft: PurchaseImportDraft) => void;
  onReview: (open: boolean) => void;
  applied: boolean;
}) {
  const [savingProduct, setSavingProduct] = useState(false);
  const [source, setSource] = useState<File | null>(null),
    [preview, setPreview] = useState(''),
    [pdf, setPdf] = useState<ArrayBuffer | null>(null);
  const [rows, setRows] = useState<PurchaseImportDraft['rows']>([]),
    [raw, setRaw] = useState(''),
    [status, setStatus] = useState(''),
    [error, setError] = useState('');
  const [total, setTotal] = useState(''),
    [vat, setVat] = useState(''),
    [currency, setCurrency] = useState(''),
    [number, setNumber] = useState(''),
    [date, setDate] = useState(''),
    [unrecognizedDate, setUnrecognizedDate] = useState(''),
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
    setUnrecognizedDate('');
    setNumber('');
    setSupplier('');
    try {
      const result = await readPurchaseDocument(file, setStatus);
      setRows(result.rows);
      setRaw(result.text);
      const header = purchaseHeader(result.text, result.supplier);
      setNumber(header.number);
      const parsedDate = parseJalaliInput(header.date);
      setDate(parsedDate ? jalaliToIso(parsedDate) : '');
      setUnrecognizedDate(parsedDate ? '' : header.date);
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
  const edit = (i: number, patch: Partial<PurchaseImportDraft['rows'][number]>) =>
    setRows((old) =>
      old.map((row, j) =>
        j === i
          ? {
              ...row,
              ...(patch.name !== undefined && patch.name !== row.name
                ? { goods: undefined, unitId: undefined }
                : {}),
              ...(patch.unitName !== undefined ? { unitId: undefined } : {}),
              ...patch,
            }
          : row,
      ),
    );
  function assignColumn(page: number, sourceCell: SourceCell, field: Field) {
    setRows((old) =>
      old.map((row) => {
        if (row.page !== page) return row;
        const nearby = row.cells?.filter(
          (c) => Math.abs(c.x - sourceCell.x) <= Math.min(c.width, sourceCell.width) / 2 + c.height / 2,
        );
        if (nearby?.length !== 1) return row;
        const text = nearby[0].text;
        const value =
          field === 'taxCode'
            ? /^\d{13}$/.test(text)
              ? text
              : ''
            : ['name', 'unitName', 'supplierCode'].includes(field)
              ? text
              : numeric(text);
        if (!value) return row;
        return {
          ...row,
          [field]: value,
          ...(field === 'name' && row.name !== value ? { goods: undefined, unitId: undefined } : {}),
          ...(field === 'unitName' ? { unitId: undefined } : {}),
        };
      }),
    );
  }
  function apply() {
    if (!source) return;
    if (unrecognizedDate) {
      setError('تاریخ خوانده‌شده از فاکتور را اصلاح کنید.');
      return;
    }
    const selected = rows.filter((r) => r.selected),
      factor = currency === 'toman' ? 10n : 1n;
    const money = (s: string) => {
      const [whole, fraction = ''] = numeric(s).split('.');
      if (!/^\d{1,18}$/.test(whole) || fraction.length > 4) return '';
      const scale = 10n ** BigInt(fraction.length);
      const scaled = BigInt(whole + fraction) * factor;
      return scaled % scale === 0n ? (scaled / scale).toString() : '';
    };
    if ((total.trim() && !money(total)) || (vat.trim() && !money(vat))) {
      setError('جمع یا مالیات سند را در واحد پول انتخابی بررسی کنید.');
      return;
    }
    if (!currency || !selected.length) {
      setError('واحد پول و حداقل یک ردیف را انتخاب کنید. جمع سند را می‌توانید در فرم خرید وارد کنید.');
      return;
    }
    if (
      selected.some(
        (r) =>
          !r.name.trim() ||
          (r.quantity && !(Number(numeric(r.quantity)) > 0)) ||
          (r.price && !money(r.price)) ||
          (r.vatAmount && !money(r.vatAmount)) ||
          (r.lineTotal && !money(r.lineTotal)) ||
          (r.discount && !money(r.discount)) ||
          (r.taxCode && !/^\d{13}$/.test(toEnglishDigits(r.taxCode))),
      )
    ) {
      setError('نام، تعداد، فی، تخفیف و شناسه اختیاری ۱۳ رقمی ردیف‌های انتخابی را بررسی کنید.');
      return;
    }
    if (
      selected.some(
        (r) =>
          r.goods && r.unitName && !r.unitId && !r.goods.units.some((u) => u.name === r.unitName?.trim()),
      )
    ) {
      setError('واحد متناظر کالا را برای واحد خوانده‌شده از سند انتخاب کنید.');
      return;
    }
    onApply({
      file: source,
      total: money(total),
      vat: money(vat),
      date,
      number,
      supplier,
      rows: selected.map((r) => ({
        ...r,
        unitId: r.unitId || r.goods?.units.find((u) => u.name === r.unitName?.trim())?.id,
        lineTotal: money(r.lineTotal ?? ''),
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
    <fieldset
      disabled={savingProduct}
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
              تاریخ فاکتور
              <Input type="date" value={date} onChange={(e) => {
                setDate(e.target.value);
                setUnrecognizedDate('');
              }} />
              {unrecognizedDate && <span>تاریخ خوانده‌شده نامعتبر است ({unrecognizedDate}). تاریخ صحیح را وارد کنید.</span>}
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
          <label>
            مالیات کل روی سند
            <Input value={vat} onChange={(e) => setVat(e.target.value)} />
          </label>
          {rows.map((r, i) => (
            <div key={i} className="space-y-1 border-t py-2">
              <label>
                <input
                  type="checkbox"
                  checked={r.selected}
                  onChange={(e) => edit(i, { selected: e.target.checked })}
                />{' '}
                ردیف {i + 1} · صفحه {r.page}
                {r.vatAmount && <span> · مالیات روی ردیف {r.vatAmount}</span>}
                {r.warning && <strong className="block">{r.warning}</strong>}
              </label>
              <details>
                <summary>متن روی سند و تعیین ستون‌های صفحه</summary>
                <p dir="rtl">{r.evidence}</p>
                {!!r.cells?.length && (
                  <div className="flex flex-wrap gap-2">
                    {r.cells.map((cell, index) => (
                      <label key={index}>
                        {cell.text}{' '}
                        <select
                          aria-label={'تعیین ستون ' + cell.text}
                          value=""
                          onChange={(e) => assignColumn(r.page, cell, e.target.value as Field)}
                        >
                          <option value="" disabled>
                            تخصیص ستون در این صفحه
                          </option>
                          {fields.map(([field, label]) => (
                            <option key={field} value={field}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                )}
              </details>
              <div className="grid gap-1 sm:grid-cols-5">
                {fields.map(([field, label]) => (
                  <label key={field}>
                    {label}
                    <Input
                      dir={field === 'name' || field === 'unitName' ? 'rtl' : 'ltr'}
                      value={r[field] ?? ''}
                      onChange={(e) => edit(i, { [field]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              {r.selected && (
                <ImportGoodsPicker
                  tenantId={tenantId}
                  name={r.name}
                  defaultVatRate={defaultVatRate}
                  goods={r.goods}
                  onSaving={setSavingProduct}
                  onPick={(goods) => edit(i, { goods, unitId: undefined })}
                />
              )}
              {r.selected && r.goods && (
                <label>
                  واحد ثبت در فاکتور{' '}
                  <select
                    value={
                      r.unitId ??
                      (r.unitName
                        ? (r.goods.units.find((u) => u.name === r.unitName?.trim())?.id ?? '')
                        : r.goods.base_unit_id)
                    }
                    onChange={(e) => edit(i, { unitId: e.target.value })}
                  >
                    <option value="" disabled>
                      انتخاب واحد
                    </option>
                    {r.goods.units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </label>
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
    </fieldset>
  );
}
