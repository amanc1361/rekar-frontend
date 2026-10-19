'use client';

/** چاپ گردش حساب شخص و صورت‌حساب رسمی روی قالب واحد (PrintSheet): مانده‌ی اول دوره و انتقال جمع/مانده */

import { PrintSheet, SheetInfo, SheetSignatures, sheetMoney, sheetNum, type SheetColumn } from '@/components/print/sheet/PrintSheet';
import { formatDate } from '@/lib/utils/format';
import type { Ledger, LedgerRow } from './types';

const n = (v: string | number | null | undefined) => Number(v ?? 0) || 0;
const fd = (v?: string | null) => (v ? formatDate(v) : '');
const dir = (v: number) => (v > 0 ? 'بد' : v < 0 ? 'بس' : '—');

const columns = (formal: boolean): SheetColumn<LedgerRow>[] => [
  { key: 'date', header: 'تاریخ', width: 9.5, align: 'center', render: (r) => fd(r.entry_date) },
  { key: 'doc', header: 'ش. سند', width: 7, align: 'center', render: (r) => sheetNum(r.document_number).replace(/٬/g, '') },
  ...(formal ? [] : [
    { key: 'type', header: 'نوع / منبع', width: 12, wrap: true, render: (r: LedgerRow) => r.document_type_title || r.source },
    { key: 'ref', header: 'شماره مبنا', width: 8, align: 'center' as const, render: (r: LedgerRow) => r.reference },
  ]),
  { key: 'desc', header: 'شرح', width: formal ? 33 : 22, wrap: true, render: (r) => r.description },
  { key: 'debit', header: 'بدهکار', width: 12, align: 'num', render: (r) => sheetMoney(r.debit), carry: 'sum', value: (r) => n(r.debit) },
  { key: 'credit', header: 'بستانکار', width: 12, align: 'num', render: (r) => sheetMoney(r.credit), carry: 'sum', value: (r) => n(r.credit) },
  { key: 'dir', header: 'تشخیص', width: 5.5, align: 'center', render: (r) => dir(n(r.balance)), carry: 'balance', value: (r) => n(r.balance), carryRender: dir },
  { key: 'bal', header: 'مانده', width: 12.5, align: 'num', render: (r) => sheetNum(Math.abs(n(r.balance))), carry: 'balance', value: (r) => n(r.balance), carryRender: (v) => sheetNum(Math.abs(v)) },
];

export function PartyLedgerPrint({ data, rows, formal, companyName, onDone }: {
  data: Ledger; rows: LedgerRow[]; formal: boolean; companyName: string; onDone: () => void;
}) {
  const open = n(data.opening_balance);
  const p = data.party;
  return (
    <PrintSheet<LedgerRow> title={formal ? 'صورت‌حساب' : 'گردش حساب شخص'} onDone={onDone} columns={columns(formal)} rows={rows}
      company={companyName ? { name: companyName } : undefined}
      meta={[<>{data.party_type_label}: <b>{p.code} — {p.name}</b></>, <>از {fd(data.from)} تا {fd(data.to)}</>,
        <>مانده‌ی پایان: <b>{sheetNum(Math.abs(n(data.closing_balance)))} {data.closing_nature}</b></>]}
      info={formal ? <SheetInfo cols={3} items={[{ k: 'کد', v: p.code }, { k: 'نام', v: <b>{p.name}</b> }, { k: 'تلفن همراه', v: <span dir="ltr">{p.mobile || '—'}</span> }]}
        note={p.address ? <><b>نشانی:</b> {p.address}</> : undefined} /> : undefined}
      opening={{ values: { debit: 0, credit: 0, dir: open, bal: open } }} totalLabel="جمع گردش دوره"
      after={formal ? <>
        <div className="ps-box">مانده‌ی حساب شما در تاریخ {fd(data.to)} مبلغ <b>{sheetNum(Math.abs(n(data.closing_balance)))}</b> ریال {data.closing_nature} است. در صورت مغایرت، لطفاً اطلاع دهید.</div>
        <SheetSignatures labels={['مهر و امضای شرکت', 'تأیید طرف حساب']} />
      </> : undefined} />
  );
}
