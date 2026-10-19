'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import { FileSpreadsheet, Printer, RefreshCw } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatDate } from '@/lib/utils/format';
import { todayIsoDate } from '@/lib/utils/jalali';
import { reportExcelAction, turnoverAction } from '../core/actions';
import type { Turnover, TurnoverRow } from '../core/types';
import { AccountSelect, AmountInput, BalanceText, downloadBase64, money, PartyPicker } from '../core/ui';
import { sourceHref } from '@/lib/accounting/sourceHref';
import { TurnoverPrint } from '../core/print';

const PAGE = 50;
const monthAgo = () => { const d = new Date(); d.setDate(d.getDate() - 30); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function TurnoverReport({ tenantId, kind, initialId, company }: { tenantId: string; kind: 'cash-account' | 'party'; initialId?: string; company: string }) {
  const [subject, setSubject] = useState<string | null>(initialId ?? null);
  const [f, setF] = useState({ from: monthAgo(), to: todayIsoDate(), source_module: '', side: '', document_type: '', document_number: '', reference: '', min_amount: '', max_amount: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Turnover | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const isParty = kind === 'party';
  const title = isParty ? 'گزارش گردش حساب شخص' : 'گردش حساب نقدی';
  const query = (p: number) => Object.fromEntries(Object.entries({ ...f, page: String(p), page_size: String(PAGE) }).filter(([, v]) => v !== ''));
  const load = (p = 1) => start(async () => {
    if (!subject) return setError(isParty ? 'شخص را انتخاب کنید' : 'حساب نقدی را انتخاب کنید');
    setError(null);
    const r = await turnoverAction(tenantId, kind, subject, query(p));
    if (r.status === 'error') return setError(r.message);
    setData(r.data);
    setPage(p);
  });
  // آمده از صفحه‌ی حساب‌ها یا شخص (?account= / ?party=): گزارش همان‌جا تهیه می‌شود، بدون کلیک دوباره
  const autoRan = useRef(false);
  useEffect(() => {
    if (initialId && !autoRan.current) { autoRan.current = true; load(1); }
  }, [initialId]); // eslint-disable-line react-hooks/exhaustive-deps
  const excel = () => start(async () => {
    if (!subject) return;
    const q = new URLSearchParams(query(1));
    const r = await reportExcelAction(tenantId, `/treasury/reports/${kind}-turnover/${subject}?${q}`);
    if (r.status === 'error') return setError(r.message);
    downloadBase64(r.data.data, r.data.filename);
  });
  // چاپ: همه‌ی ردیف‌های فیلترشده (صفحه به صفحه) روی قالب واحد
  const [printRows, setPrintRows] = useState<TurnoverRow[] | null>(null);
  const printAll = () => start(async () => {
    if (!subject || !data) return;
    const all: TurnoverRow[] = [];
    for (let p = 1; p <= Math.max(1, Math.ceil(data.total / PAGE)); p++) {
      const r = await turnoverAction(tenantId, kind, subject, query(p));
      if (r.status === 'error') return setError(r.message);
      all.push(...r.data.rows);
    }
    setPrintRows(all);
  });
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1;
  const sel = (id: string, value: string, opts: [string, string][], onChange: (v: string) => void) => (
    <select id={id} value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm">
      {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-lg border border-[var(--border-primary)] p-3 md:grid-cols-4 print:hidden">
        <FormField label={isParty ? 'شخص' : 'حساب نقدی'} htmlFor="tv_subject" required className="md:col-span-2">
          {isParty ? <PartyPicker id="tv_subject" tenantId={tenantId} value={subject} onChange={(p) => setSubject(p?.id ?? null)} />
            : <AccountSelect id="tv_subject" tenantId={tenantId} kinds={['bank', 'cash', 'petty']} value={subject} onChange={(id) => setSubject(id)} />}
        </FormField>
        <FormField label="از تاریخ" htmlFor="tv_from"><JalaliDateInput id="tv_from" value={f.from} onChange={(v) => setF({ ...f, from: v })} /></FormField>
        <FormField label="تا تاریخ" htmlFor="tv_to"><JalaliDateInput id="tv_to" value={f.to} onChange={(v) => setF({ ...f, to: v })} /></FormField>
        <FormField label="نوع عملیات / ماژول" htmlFor="tv_mod">{sel('tv_mod', f.source_module, [['', 'همه'], ['STORE', 'فروشگاه'], ['TREASURY', 'خزانه‌داری'], ['INVENTORY', 'انبار']], (v) => setF({ ...f, source_module: v }))}</FormField>
        <FormField label="نوع سند" htmlFor="tv_type">{sel('tv_type', f.document_type, [['', 'همه'], ['MANUAL', 'سند دستی']], (v) => setF({ ...f, document_type: v }))}</FormField>
        <FormField label="بدهکار / بستانکار" htmlFor="tv_side">{sel('tv_side', f.side, [['', 'هر دو'], ['debit', 'بدهکار'], ['credit', 'بستانکار']], (v) => setF({ ...f, side: v }))}</FormField>
        <FormField label="شماره سند" htmlFor="tv_doc"><Input id="tv_doc" dir="ltr" value={f.document_number} onChange={(e) => setF({ ...f, document_number: e.target.value.replace(/\D/g, '') })} /></FormField>
        <FormField label="شماره مرجع" htmlFor="tv_ref"><Input id="tv_ref" value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} /></FormField>
        <FormField label="مبلغ از" htmlFor="tv_min"><AmountInput id="tv_min" value={f.min_amount} onChange={(v) => setF({ ...f, min_amount: v })} /></FormField>
        <FormField label="مبلغ تا" htmlFor="tv_max"><AmountInput id="tv_max" value={f.max_amount} onChange={(v) => setF({ ...f, max_amount: v })} /></FormField>
        <div className="flex items-end gap-2 md:col-span-2">
          <Button variant="primary" iconStart={<RefreshCw size={14} />} loading={pending} onClick={() => load(1)}>تهیه‌ی گزارش</Button>
          {data && <Button variant="outline" iconStart={<FileSpreadsheet size={14} />} onClick={excel} disabled={pending}>Excel</Button>}
          {data && <Button variant="outline" iconStart={<Printer size={14} />} onClick={printAll}>چاپ</Button>}
        </div>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {data && (
        <div className="space-y-3">
          <div className="hidden text-center print:block">
            <div className="font-bold">{company}</div><div>{title}</div>
            <div className="text-xs">تهیه: {new Date().toLocaleString('fa-IR')}</div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 rounded-md bg-[var(--bg-secondary)] px-3 py-2 text-sm">
            {isParty ? <>
              <span>کد: <b>{data.subject.code}</b></span><span>نام: <b>{data.subject.name}</b></span><span>نوع: <b>{data.subject.party_type_label}</b></span>
            </> : <span>{data.subject.kind_label}: <b>{data.subject.title}</b> (کد {data.subject.code})</span>}
            <span>بازه: <b>{formatDate(data.from)} تا {formatDate(data.to)}</b></span>
            <span>مانده‌ی اول دوره: <b><BalanceText value={data.opening_balance} /></b></span>
          </div>
          <div className="overflow-x-auto rounded-lg border border-[var(--border-primary)]">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
                <tr>{['تاریخ', 'شماره سند', 'نوع عملیات', ...(isParty ? [] : ['شماره مرجع', 'حساب']), 'شرح', isParty ? 'بدهکار' : 'دریافت', isParty ? 'بستانکار' : 'پرداخت', 'مانده'].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {data.rows.length === 0 && <tr><td colSpan={isParty ? 7 : 9} className="px-3 py-6 text-center text-[var(--text-tertiary)]">گردشی در این بازه نیست.</td></tr>}
                {data.rows.map((r, i) => (
                  <tr key={`${r.entry_id}-${i}`} className="border-t border-[var(--border-primary)]">
                    <td className="px-3 py-2">{formatDate(r.entry_date)}</td>
                    <td className="px-3 py-2"><Link className="hover:underline" href={`/tenants/${tenantId}/accounting/journal/${r.entry_id}`}>{r.document_number.toLocaleString('fa-IR')}</Link>
                      {r.status === 'temp' && <span className="ms-1 text-xs text-[var(--text-tertiary)]">(موقت)</span>}</td>
                    <td className="px-3 py-2"><Link className="hover:underline" href={sourceHref(tenantId, r.source_module, r.source_document_type, r.source_document_id, r.entry_id)}>{r.operation}</Link></td>
                    {!isParty && <td className="px-3 py-2">{r.reference}</td>}
                    {!isParty && <td className="px-3 py-2 text-xs">{r.account_code} {r.account_name}</td>}
                    <td className="px-3 py-2">{r.description}</td>
                    <td className="px-3 py-2 text-end">{Number(r.debit) ? money(r.debit) : ''}</td>
                    <td className="px-3 py-2 text-end">{Number(r.credit) ? money(r.credit) : ''}</td>
                    <td className="px-3 py-2 text-end"><BalanceText value={r.balance} /></td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-[var(--border-primary)] font-semibold">
                <tr><td colSpan={isParty ? 4 : 6} className="px-3 py-2">جمع ({data.total.toLocaleString('fa-IR')} ردیف) و مانده‌ی پایان دوره</td>
                  <td className="px-3 py-2 text-end">{money(data.total_debit)}</td><td className="px-3 py-2 text-end">{money(data.total_credit)}</td>
                  <td className="px-3 py-2 text-end"><BalanceText value={data.closing_balance} /> <span className="text-xs">({data.closing_nature})</span></td></tr>
              </tfoot>
            </table>
          </div>
          {pages > 1 && (
            <div className="flex items-center justify-center gap-3 text-sm print:hidden">
              <Button size="sm" variant="outline" disabled={page <= 1 || pending} onClick={() => load(page - 1)}>قبلی</Button>
              <span>صفحه‌ی {page.toLocaleString('fa-IR')} از {pages.toLocaleString('fa-IR')}</span>
              <Button size="sm" variant="outline" disabled={page >= pages || pending} onClick={() => load(page + 1)}>بعدی</Button>
            </div>
          )}
          <p className="text-xs text-[var(--text-tertiary)] print:hidden">منبع: دفتر حسابداری (اسناد موقت و قطعی). مانده‌ی جاری روی کل دفتر و به ترتیب ثبت حساب می‌شود؛ فیلترها فقط ردیف‌های نمایش را محدود می‌کنند.</p>
        </div>
      )}
      {data && printRows && <TurnoverPrint data={data} rows={printRows} party={isParty} title={title} companyName={company} onDone={() => setPrintRows(null)}
        subject={Object.values(data.subject).filter(Boolean).slice(0, 2).join(' — ')} debitLabel={isParty ? 'بدهکار' : 'دریافت'} creditLabel={isParty ? 'بستانکار' : 'پرداخت'} />}
    </div>
  );
}
