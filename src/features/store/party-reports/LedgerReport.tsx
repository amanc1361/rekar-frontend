'use client';

import { useRetailWorkspace } from '@/features/store/workspace';
import { retailSourceHref } from '@/features/retail/source-path';

import Link from 'next/link';
import { useEffect, useState, useTransition } from 'react';
import { FileSpreadsheet, Printer, RefreshCw } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { sourceHref } from '@/lib/accounting/sourceHref';
import { formatDate } from '@/lib/utils/format';
import { todayIsoDate } from '@/lib/utils/jalali';
import { fileAction, ledgerAction } from './actions';
import { operationLabel, type Ledger } from './types';
import { downloadFile, money, nature, PartySelect } from './ui';
import { PartyLedgerPrint } from './print';

const PAGE = 50;
const monthAgo = () => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().slice(0, 10); };

/** گردش حساب شخص — گزارش داخلی و تحلیلی: همه‌ی گردش تفصیلی شخص در دفتر، با منبع هر ردیف و Drill-down */
export function LedgerReport({ tenantId, initialParty, company }: { tenantId: string; initialParty?: string; company: string }) {
  const retail = useRetailWorkspace();
  const [party, setParty] = useState<string | null>(initialParty ?? null);
  const [f, setF] = useState({ from: monthAgo(), to: todayIsoDate(), source_module: '', document_type: '', side: '', document_number: '', reference: '' });
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Ledger | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const query = (p: number) => Object.fromEntries(Object.entries({ ...f, page: String(p), page_size: String(PAGE) }).filter(([, v]) => v !== ''));
  const load = (p = 1) => start(async () => {
    if (!party) return setError('طرف حساب را انتخاب کنید');
    setError(null);
    const r = await ledgerAction(tenantId, party, query(p));
    if (r.status === 'error') return setError(r.message);
    setData(r.data);
    setPage(p);
  });
  useEffect(() => { if (initialParty) load(1); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // چاپ: همه‌ی ردیف‌های فیلترشده روی قالب واحد
  const [printRows, setPrintRows] = useState<Ledger['rows'] | null>(null);
  const printAll = () => start(async () => {
    if (!party) return;
    const r = await ledgerAction(tenantId, party, { ...query(1), export: '1' });
    if (r.status === 'error') return setError(r.message);
    setPrintRows(r.data.rows);
  });
  const excel = () => start(async () => {
    if (!party) return;
    const r = await fileAction(tenantId, `/ledger/${party}?${new URLSearchParams(query(1))}&format=xlsx`);
    if (r.status === 'error') return setError(r.message);
    downloadFile(r.data.data, r.data.filename, r.data.type);
  });
  const pages = data ? Math.max(1, Math.ceil(data.total / PAGE)) : 1;
  const sel = (id: string, value: string, opts: [string, string][], on: (v: string) => void) => (
    <select id={id} value={value} onChange={(e) => on(e.target.value)} className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm">
      {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
  return (
    <div className="space-y-4">
      <div className="grid gap-3 rounded-lg border border-[var(--border-primary)] p-3 md:grid-cols-4 print:hidden">
        <FormField label="طرف حساب" htmlFor="lg_party" required className="md:col-span-2"><PartySelect id="lg_party" tenantId={tenantId} value={party} onChange={(id) => setParty(id)} /></FormField>
        <FormField label="از تاریخ" htmlFor="lg_from"><JalaliDateInput id="lg_from" value={f.from} onChange={(v) => setF({ ...f, from: v })} /></FormField>
        <FormField label="تا تاریخ" htmlFor="lg_to"><JalaliDateInput id="lg_to" value={f.to} onChange={(v) => setF({ ...f, to: v })} /></FormField>
        <FormField label="منبع" htmlFor="lg_mod">{sel('lg_mod', f.source_module, [['', 'همه'], ['STORE', 'فروشگاه'], ['TREASURY', 'خزانه‌داری'], ['INVENTORY', 'انبار']], (v) => setF({ ...f, source_module: v }))}</FormField>
        <FormField label="نوع سند" htmlFor="lg_type">{sel('lg_type', f.document_type, [['', 'همه'], ['MANUAL', 'سند دستی']], (v) => setF({ ...f, document_type: v }))}</FormField>
        <FormField label="بدهکار / بستانکار" htmlFor="lg_side">{sel('lg_side', f.side, [['', 'هر دو'], ['debit', 'بدهکار'], ['credit', 'بستانکار']], (v) => setF({ ...f, side: v }))}</FormField>
        <FormField label="شماره سند / مبنا" htmlFor="lg_doc">
          <div className="flex gap-2">
            <Input id="lg_doc" dir="ltr" placeholder="سند" value={f.document_number} onChange={(e) => setF({ ...f, document_number: e.target.value.replace(/\D/g, '') })} />
            <Input aria-label="شماره مبنا" placeholder="مبنا" value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} />
          </div>
        </FormField>
        <div className="flex items-end gap-2 md:col-span-4">
          <Button variant="primary" iconStart={<RefreshCw size={14} />} loading={pending} onClick={() => load(1)}>تهیه‌ی گزارش</Button>
          {data && <Button variant="outline" iconStart={<FileSpreadsheet size={14} />} onClick={excel} disabled={pending}>Excel</Button>}
          {data && <Button variant="outline" iconStart={<Printer size={14} />} onClick={printAll}>چاپ</Button>}
        </div>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {data && (
        <div className="space-y-3">
          <div className="hidden border-b border-black pb-2 text-center print:block"><div className="text-xs">{company}</div><div className="font-bold">گردش حساب شخص</div>
            <div className="text-xs">تهیه: {new Date().toLocaleString('fa-IR')}</div></div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 rounded-md bg-[var(--bg-secondary)] px-3 py-2 text-sm print:bg-transparent">
            <span>کد: <b>{data.party.code}</b></span><span>نام: <b>{data.party.name}</b></span><span>نوع: <b>{data.party_type_label}</b></span>
            <span>بازه: <b>{formatDate(data.from)} تا {formatDate(data.to)}</b></span>
            <span>مانده‌ی ابتدای دوره: <b>{money(data.opening_balance)} {nature(data.opening_balance)}</b></span>
          </div>
          <div className="overflow-x-auto rounded-lg border border-[var(--border-primary)]">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
                <tr>{['ردیف', 'تاریخ', 'شماره سند', 'نوع / منبع', 'شماره مبنا', 'شرح', retail ? 'افزایش بدهی شخص' : 'بدهکار', retail ? 'کاهش بدهی شخص' : 'بستانکار', 'مانده', 'تشخیص'].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {data.rows.length === 0 && <tr><td colSpan={10} className="px-3 py-6 text-center text-[var(--text-tertiary)]">در بازه‌ی انتخاب‌شده موردی یافت نشد.</td></tr>}
                {data.rows.map((r, i) => (
                  <tr key={`${r.entry_id}-${i}`} className="border-t border-[var(--border-primary)]">
                    <td className="px-3 py-2">{((page - 1) * PAGE + i + 1).toLocaleString('fa-IR')}</td>
                    <td className="px-3 py-2">{formatDate(r.entry_date)}</td>
                    <td className="px-3 py-2">{retail ? r.document_number.toLocaleString('fa-IR') : <Link className="hover:underline" href={`/tenants/${tenantId}/accounting/journal/${r.entry_id}`}>{r.document_number.toLocaleString('fa-IR')}</Link>}
                      {r.status === 'temp' && <span className="ms-1 text-xs text-[var(--text-tertiary)]">(موقت)</span>}</td>
                    <td className="px-3 py-2"><>{retail ? (retailSourceHref(tenantId, r.source_module, r.source_document_type, r.source_document_id) ? <Link className="hover:underline" href={retailSourceHref(tenantId, r.source_module, r.source_document_type, r.source_document_id)!}>{operationLabel(r)}</Link> : operationLabel(r)) : <Link className="hover:underline" href={sourceHref(tenantId, r.source_module, r.source_document_type, r.source_document_id, r.entry_id)}>{operationLabel(r)}</Link>}</></td>
                    <td className="px-3 py-2">{r.reference}</td>
                    <td className="px-3 py-2">{r.description}</td>
                    <td className="px-3 py-2 text-end">{Number(r.debit) ? money(r.debit) : ''}</td>
                    <td className="px-3 py-2 text-end">{Number(r.credit) ? money(r.credit) : ''}</td>
                    <td className="px-3 py-2 text-end">{money(r.balance)}</td>
                    <td className="px-3 py-2">{nature(r.balance)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="border-t-2 border-[var(--border-primary)] font-semibold">
                <tr><td colSpan={6} className="px-3 py-2">جمع دوره ({data.total.toLocaleString('fa-IR')} ردیف) — مانده‌ی پایان دوره</td>
                  <td className="px-3 py-2 text-end">{money(data.total_debit)}</td><td className="px-3 py-2 text-end">{money(data.total_credit)}</td>
                  <td className="px-3 py-2 text-end">{money(data.closing_balance)}</td><td className="px-3 py-2">{data.closing_nature}</td></tr>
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
          <p className="text-xs text-[var(--text-tertiary)] print:hidden">منبع: دفتر حسابداری؛ مانده‌ی جاری روی کل دفتر و به ترتیب ثبت حساب می‌شود و فیلترها فقط ردیف‌های نمایش را محدود می‌کنند. جمع‌ها مربوط به ردیف‌های منطبق با فیلتر و مانده‌ی پایان دوره مربوط به کل گردش دوره است.</p>
        </div>
      )}
      {data && printRows && <PartyLedgerPrint data={data} rows={printRows} formal={false} companyName={company} onDone={() => setPrintRows(null)} />}
    </div>
  );
}
