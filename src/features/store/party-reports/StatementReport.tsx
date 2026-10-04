'use client';

import { useEffect, useState, useTransition } from 'react';
import { FileDown, FileSpreadsheet, Printer, RefreshCw } from 'lucide-react';
import { Alert, Button, FormField } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatDate } from '@/lib/utils/format';
import { todayIsoDate } from '@/lib/utils/jalali';
import { fileAction, ledgerAction } from './actions';
import { operationLabel, type Ledger } from './types';
import { downloadFile, money, nature, PartySelect } from './ui';
import { PartyLedgerPrint } from './print';

const monthAgo = () => { const d = new Date(); d.setDate(d.getDate() - 30); return d.toISOString().slice(0, 10); };

/** صورت‌حساب شخص — همان داده‌ی گردش (همه‌ی ردیف‌های دوره)، با نمایش رسمی برای چاپ و ارائه به طرف حساب */
export function StatementReport({ tenantId, initialParty, company }: { tenantId: string; initialParty?: string; company: string }) {
  const [party, setParty] = useState<string | null>(initialParty ?? null);
  const [range, setRange] = useState({ from: monthAgo(), to: todayIsoDate() });
  const [data, setData] = useState<Ledger | null>(null);
  const [printing, setPrinting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const q = () => new URLSearchParams({ from: range.from, to: range.to });
  const load = () => start(async () => {
    if (!party) return setError('طرف حساب را انتخاب کنید');
    setError(null);
    const r = await ledgerAction(tenantId, party, { from: range.from, to: range.to, export: '1' });
    if (r.status === 'error') return setError(r.message);
    setData(r.data);
  });
  useEffect(() => { if (initialParty) load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const file = (path: string) => start(async () => {
    const r = await fileAction(tenantId, path);
    if (r.status === 'error') return setError(r.message);
    downloadFile(r.data.data, r.data.filename, r.data.type);
  });
  const desc = (r: Ledger['rows'][number]) => [operationLabel(r) + (r.reference ? ` ${r.reference}` : ''), r.description && !r.description.includes(operationLabel(r)) ? r.description : '']
    .filter(Boolean).join(' — ');
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-[var(--border-primary)] p-3 print:hidden">
        <FormField label="طرف حساب" htmlFor="st_party" required className="min-w-72"><PartySelect id="st_party" tenantId={tenantId} value={party} onChange={(id) => setParty(id)} /></FormField>
        <FormField label="از تاریخ" htmlFor="st_from"><JalaliDateInput id="st_from" value={range.from} onChange={(v) => setRange({ ...range, from: v })} /></FormField>
        <FormField label="تا تاریخ" htmlFor="st_to"><JalaliDateInput id="st_to" value={range.to} onChange={(v) => setRange({ ...range, to: v })} /></FormField>
        <Button variant="primary" iconStart={<RefreshCw size={14} />} loading={pending} onClick={load}>تهیه‌ی صورت‌حساب</Button>
        {data && <>
          <Button variant="outline" iconStart={<Printer size={14} />} onClick={() => setPrinting(true)}>چاپ</Button>
          <Button variant="outline" iconStart={<FileDown size={14} />} disabled={pending} onClick={() => file(`/statement/${party}/pdf?${q()}`)}>PDF</Button>
          <Button variant="outline" iconStart={<FileSpreadsheet size={14} />} disabled={pending} onClick={() => file(`/ledger/${party}?${q()}&format=xlsx&statement=1`)}>Excel</Button>
        </>}
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {data && (
        <div className="mx-auto max-w-4xl rounded-lg border border-[var(--border-primary)] bg-white p-8 text-[13px] text-black print:max-w-none print:border-0 print:p-0">
          <div className="mb-4 flex items-end justify-between border-b-2 border-black pb-2">
            <div><div className="text-xs text-gray-600">{company}</div><h2 className="text-xl font-bold">صورت‌حساب شخص</h2></div>
            <div className="text-xs text-gray-600">تاریخ تهیه: {formatDate(new Date().toISOString())}</div>
          </div>
          <div className="mb-4 grid grid-cols-3 gap-x-6 gap-y-1">
            <div>طرف حساب: <b>{data.party.name}</b></div><div>کد: <b>{data.party.code}</b></div><div>نوع: {data.party_type_label}</div>
            <div>بازه: <b>{formatDate(data.from)}</b> تا <b>{formatDate(data.to)}</b></div>{data.party.mobile && <div>تلفن: <span dir="ltr">{data.party.mobile}</span></div>}
          </div>
          <table className="w-full border-collapse">
            <thead><tr className="bg-gray-100">{['تاریخ', 'شرح', 'شماره سند', 'بدهکار', 'بستانکار', 'مانده', 'تشخیص'].map((h) => <th key={h} className="border border-gray-400 px-2 py-1.5 text-start">{h}</th>)}</tr></thead>
            <tbody>
              <tr><td className="border border-gray-400 px-2 py-1">{formatDate(data.from)}</td><td className="border border-gray-400 px-2 py-1" colSpan={4}>مانده‌ی ابتدای دوره</td>
                <td className="border border-gray-400 px-2 py-1 text-end">{money(data.opening_balance)}</td><td className="border border-gray-400 px-2 py-1">{nature(data.opening_balance)}</td></tr>
              {data.rows.length === 0 && <tr><td colSpan={7} className="border border-gray-400 px-2 py-3 text-center text-gray-500">در بازه‌ی انتخاب‌شده گردشی ثبت نشده است.</td></tr>}
              {data.rows.map((r, i) => (
                <tr key={`${r.entry_id}-${i}`} className="break-inside-avoid">
                  <td className="border border-gray-400 px-2 py-1 whitespace-nowrap">{formatDate(r.entry_date)}</td>
                  <td className="border border-gray-400 px-2 py-1">{desc(r)}</td>
                  <td className="border border-gray-400 px-2 py-1">{r.document_number.toLocaleString('fa-IR')}</td>
                  <td className="border border-gray-400 px-2 py-1 text-end">{Number(r.debit) ? money(r.debit) : ''}</td>
                  <td className="border border-gray-400 px-2 py-1 text-end">{Number(r.credit) ? money(r.credit) : ''}</td>
                  <td className="border border-gray-400 px-2 py-1 text-end">{money(r.balance)}</td>
                  <td className="border border-gray-400 px-2 py-1">{nature(r.balance)}</td>
                </tr>
              ))}
              <tr className="bg-gray-100 font-bold"><td className="border border-gray-400 px-2 py-1.5" colSpan={3}>جمع</td>
                <td className="border border-gray-400 px-2 py-1.5 text-end">{money(data.total_debit)}</td><td className="border border-gray-400 px-2 py-1.5 text-end">{money(data.total_credit)}</td>
                <td className="border border-gray-400 px-2 py-1.5 text-end">{money(data.closing_balance)}</td><td className="border border-gray-400 px-2 py-1.5">{data.closing_nature}</td></tr>
            </tbody>
          </table>
          <p className="mt-3">مانده‌ی نهایی در {formatDate(data.to)}: <b>{money(data.closing_balance)} ریال — {data.closing_nature}</b></p>
          <div className="mt-12 flex justify-around"><div>مهر و امضای شرکت</div><div>تأیید طرف حساب</div></div>
        </div>
      )}
      {data && printing && <PartyLedgerPrint data={data} rows={data.rows} formal companyName={company} onDone={() => setPrinting(false)} />}
    </div>
  );
}
