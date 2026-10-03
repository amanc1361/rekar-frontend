'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, Printer } from 'lucide-react';
import { Button } from '@/components/ui';
import { amountToPersianWords } from '@/lib/utils/amountToWords';
import { formatDate } from '@/lib/utils/format';
import type { Party } from '@/features/store/parties/types';
import type { Invoice, InvoiceKind } from './types';
import { KIND, SETTLEMENT_LABEL } from './types';

export type PrintSize = 'a4' | 'a5' | 'receipt';
type Company = { name: string; legal_name: string | null; national_id: string | null; tax_id: string | null; logo_url: string | null };

const SIZES: { key: PrintSize; label: string }[] = [{ key: 'a4', label: 'A4' }, { key: 'a5', label: 'A5' }, { key: 'receipt', label: 'فیش ۸ سانتی' }];
// اندازه‌ی کاغذ برای همین صفحه (بر قاعده‌ی سراسری A4 غلبه می‌کند؛ شماره‌ی صفحه‌ی حاشیه حذف)
const PAGE_CSS: Record<PrintSize, string> = {
  a4: '@page { size: A4 portrait; margin: 10mm; @bottom-center { content: none } @bottom-left { content: none } }',
  a5: '@page { size: A5 portrait; margin: 7mm; @bottom-center { content: none } @bottom-left { content: none } }',
  receipt: '@page { size: 80mm auto; margin: 2mm 3mm; @bottom-center { content: none } @bottom-left { content: none } } html, body { font-size: 9pt !important; }',
};

const fa = (n: number | string, frac = 0) => Number(n).toLocaleString('fa-IR', { maximumFractionDigits: frac });
// مانده: بدهکار عدد ساده، بستانکار در پرانتز
const balance = (n: number) => (n > 0 ? `${fa(n)} بدهکار` : n < 0 ? `(${fa(-n)}) بستانکار` : fa(0));

/**
 * چاپ فاکتور در سه اندازه: A4، A5 و فیش ۸ سانتی. دکمه‌ی «چاپ» (F1) پنجره‌ی چاپ مرورگر را باز
 * می‌کند. مانده‌ی قبلی = مانده‌ی فعلی طرف حساب (از Accounting) منهای اثر همین فاکتور.
 */
export function InvoicePrint({ kind, inv, company, party, currentBalance, backHref }: {
  kind: InvoiceKind; inv: Invoice; company: Company | null; party: Party | null; currentBalance: number | null; backHref: string;
}) {
  const [size, setSize] = useState<PrintSize>('a4');
  const [printedAt, setPrintedAt] = useState('');
  useEffect(() => {
    try { const s = localStorage.getItem('rekar.invoice.print-size') as PrintSize | null; if (s && PAGE_CSS[s]) setSize(s); } catch { /* بدون ذخیره‌سازی */ }
    setPrintedAt(new Intl.DateTimeFormat('fa-IR-u-ca-persian', { dateStyle: 'short', timeStyle: 'short' }).format(new Date()));
  }, []);
  const choose = (s: PrintSize) => { setSize(s); try { localStorage.setItem('rekar.invoice.print-size', s); } catch { /* */ } };

  const final = Number(inv.final_amount);
  const effect = kind === 'sale' ? final : kind === 'purchase' ? -final : 0; // اثر فاکتور بر مانده‌ی طرف حساب (بدهکار − بستانکار)
  const prev = currentBalance === null ? null : currentBalance - effect;
  const totals: [string, string][] = [
    ['جمع کالا و خدمات', fa(inv.gross_total)], ['تخفیف', fa(inv.line_discount_total)], ['مالیات بر ارزش افزوده', fa(inv.vat_total)],
    ['اضافات', fa(inv.additions_total)], ['سایر کسورات', fa(inv.deductions_total)], ['جمع فاکتور', fa(final)],
    // پیش‌فاکتور اثری بر مانده ندارد ← سطرهای مانده چاپ نمی‌شوند
    ...(prev === null || kind === 'proforma' ? [] : [['مانده حساب قبلی', balance(prev)], ['قابل پرداخت', balance(prev + effect)]] as [string, string][]),
  ];
  const companyName = company?.legal_name || company?.name || '';
  const partyRole = KIND[kind].party;

  return (
    <div>
      <style dangerouslySetInnerHTML={{ __html: `@media print { ${PAGE_CSS[size]} }` }} />
      <div className="no-print mb-4 flex flex-wrap items-center gap-3">
        <Link href={backHref} className="flex items-center gap-1 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"><ArrowRight size={14} /> بازگشت</Link>
        <div className="flex-1" />
        <div role="radiogroup" aria-label="اندازه‌ی چاپ" className="inline-flex gap-1 rounded-lg bg-[var(--bg-secondary)] p-1">
          {SIZES.map((s) => (
            <label key={s.key} className={`flex h-8 cursor-pointer items-center rounded-md px-3 text-sm ${size === s.key ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>
              <input type="radio" className="sr-only" name="print-size" checked={size === s.key} onChange={() => choose(s.key)} />{s.label}
            </label>
          ))}
        </div>
        <Button type="button" variant="primary" iconStart={<Printer size={15} />} onClick={() => window.print()} title="F1">چاپ</Button>
      </div>

      <div className={`print-area mx-auto bg-white text-black ${size === 'receipt' ? 'w-[76mm] text-[11px]' : size === 'a5' ? 'max-w-[148mm] text-[11px]' : 'max-w-[210mm] text-[12px]'}`}>
        {size === 'receipt' ? (
          <div className="space-y-2 p-1 font-[inherit] leading-5">
            <div className="text-center">
              {company?.logo_url && <img src={company.logo_url} alt="" className="mx-auto mb-1 h-12 object-contain" />}
              <div className="text-[13px] font-bold">{companyName}</div>
              <div>{KIND[kind].title}</div>
            </div>
            <div className="flex justify-between border-y border-dashed border-black py-1">
              <span>شماره: {fa(inv.invoice_number)}</span><span>{formatDate(inv.invoice_date)}</span>
            </div>
            {kind === 'proforma' && <div className="text-center">معتبر تا: {formatDate(inv.valid_until ?? '')}</div>}
            <div>{partyRole}: {inv.party_name} ({inv.party_code})</div>
            <div className="border-b border-dashed border-black pb-1">
              {(inv.lines ?? []).map((l) => (
                <div key={l.line_no} className="py-0.5">
                  <div className="font-medium">{l.item_name}</div>
                  <div className="flex justify-between tabular-nums">
                    <span>{fa(l.quantity, 3)} {l.unit_name} × {fa(l.unit_price)}</span><span>{fa(l.net_amount)}</span>
                  </div>
                  {Number(l.discount_amount) > 0 && <div className="text-[10px]">تخفیف: {fa(l.discount_amount)}</div>}
                </div>
              ))}
            </div>
            <div className="space-y-0.5">
              {totals.map(([k, v]) => (
                <div key={k} className={`flex justify-between tabular-nums ${k === 'جمع فاکتور' || k === 'قابل پرداخت' ? 'text-[12px] font-bold' : ''}`}><span>{k}</span><span>{v}</span></div>
              ))}
            </div>
            <div className="border-t border-dashed border-black pt-1 text-[10px]">{amountToPersianWords(final)}</div>
            {inv.description && <div className="text-[10px]">{inv.description}</div>}
            <div className="text-center text-[10px]">چاپ: {printedAt}</div>
          </div>
        ) : (
          <div className="space-y-3 p-2">
            <div className="flex items-start justify-between gap-4 border-b-2 border-black pb-2">
              <div className="flex items-center gap-3">
                {company?.logo_url && <img src={company.logo_url} alt="" className="h-16 w-16 object-contain" />}
                <div>
                  <div className="text-[15px] font-bold">{companyName}</div>
                  {company?.tax_id && <div>کد اقتصادی: <span dir="ltr">{company.tax_id}</span></div>}
                  {company?.national_id && <div>شناسه‌ی ملی: <span dir="ltr">{company.national_id}</span></div>}
                </div>
              </div>
              <div className="self-center text-[16px] font-bold">{KIND[kind].title}</div>
              <div className="min-w-[9rem] space-y-0.5 text-left">
                <div>شماره: <b className="tabular-nums">{fa(inv.invoice_number)}</b></div>
                <div>تاریخ: <b>{formatDate(inv.invoice_date)}</b></div>
                {kind === 'proforma' && <div>معتبر تا: <b>{formatDate(inv.valid_until ?? '')}</b></div>}
                <div>تسویه: {SETTLEMENT_LABEL[inv.settlement_type]}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-x-4 gap-y-1 rounded border border-black p-2">
              <div className="col-span-3 text-[11px] font-bold">مشخصات {partyRole}</div>
              <div>نام: <b>{inv.party_name}</b></div>
              <div>کد: <b className="tabular-nums">{inv.party_code}</b></div>
              <div>{party?.legal_kind === 'legal' ? 'شناسه‌ی ملی' : 'کد ملی'}: <span dir="ltr">{party?.national_id || '—'}</span></div>
              <div>کد اقتصادی: <span dir="ltr">{party?.economic_code || '—'}</span></div>
              <div>تلفن: <span dir="ltr">{party?.mobile || party?.phone || '—'}</span></div>
              <div>کد پستی: <span dir="ltr">{party?.postal_code || '—'}</span></div>
              {party?.address && <div className="col-span-3">نشانی: {[party.province_name, party.city_name, party.address].filter(Boolean).join('، ')}</div>}
            </div>

            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-gray-100">
                  {['ردیف', 'کد', 'شرح کالا/خدمت', 'مقدار', 'واحد', 'فی', 'تخفیف', 'مبلغ', 'توضیحات'].map((h) => (
                    <th key={h} className="border border-black px-1 py-1 text-center font-bold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(inv.lines ?? []).map((l) => (
                  <tr key={l.line_no}>
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">{fa(l.line_no)}</td>
                    <td className="border border-black px-1 py-0.5 text-center" dir="ltr">{l.item_code}</td>
                    <td className="border border-black px-1 py-0.5">{l.item_name}</td>
                    <td className="border border-black px-1 py-0.5 text-center tabular-nums">{fa(l.quantity, 3)}</td>
                    <td className="border border-black px-1 py-0.5 text-center">{l.unit_name}</td>
                    <td className="border border-black px-1 py-0.5 text-left tabular-nums">{fa(l.unit_price)}</td>
                    <td className="border border-black px-1 py-0.5 text-left tabular-nums">{Number(l.discount_amount) ? fa(l.discount_amount) : '—'}</td>
                    <td className="border border-black px-1 py-0.5 text-left tabular-nums">{fa(l.net_amount)}</td>
                    <td className="border border-black px-1 py-0.5">{l.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 space-y-2">
                {inv.description && <div><b>توضیحات:</b> {inv.description}</div>}
                <div className="rounded border border-black p-2"><b>مبلغ نهایی به حروف:</b> {amountToPersianWords(final)}</div>
              </div>
              <table className="w-64 border-collapse">
                <tbody>
                  {totals.map(([k, v]) => (
                    <tr key={k} className={k === 'جمع فاکتور' || k === 'قابل پرداخت' ? 'font-bold' : ''}>
                      <td className="border border-black px-2 py-0.5">{k}</td>
                      <td className="border border-black px-2 py-0.5 text-left tabular-nums">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid grid-cols-2 gap-8 pt-6 text-center">
              <div className="border-t border-black pt-1">مهر و امضای فروشنده</div>
              <div className="border-t border-black pt-1">مهر و امضای خریدار</div>
            </div>
            <div className="pt-2 text-[10px] text-gray-600">تاریخ و ساعت چاپ: {printedAt}</div>
          </div>
        )}
      </div>
    </div>
  );
}
