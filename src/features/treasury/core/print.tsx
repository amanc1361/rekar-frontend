'use client';

/** چاپ‌های خزانه‌داری روی قالب واحد (PrintSheet): قبض، انتقال وجه، نقدینگی و گردش حساب */

import type { ReactNode } from 'react';
import { PrintSheet, SheetInfo, SheetSignatures, sheetMoney, sheetNum, usePrintRequest, type SheetColumn, type SheetRow } from '@/components/print/sheet/PrintSheet';
import { amountToPersianWords } from '@/lib/utils/amountToWords';
import { formatDate } from '@/lib/utils/format';
import { CHEQUE_STATUS_LABEL, KIND_LABEL, METHOD_LABEL, VOUCHER_LABEL, type AccountKind, type Liquidity, type Transfer, type Turnover, type TurnoverRow, type Voucher, type VoucherLine } from './types';

const n = (v: string | number | null | undefined) => Number(v ?? 0) || 0;
const company = (name: string) => (name ? { name } : undefined);
const dir = (v: number) => (v > 0 ? 'بد' : v < 0 ? 'بس' : '—');
/** تاریخ امن: مقدار خالی ← خالی (formatDate روی رشته‌ی خالی خطا می‌دهد) */
const fd = (v?: string | null) => (v ? formatDate(v) : '');

export function VoucherPrint({ v, companyName }: { v: Voucher; companyName: string }) {
  const [printing, done] = usePrintRequest();
  if (!printing) return null;
  const receipt = v.kind === 'receipt';
  const columns: SheetColumn<VoucherLine>[] = [
    { key: 'no', header: 'ردیف', width: 5, align: 'center', render: (l) => sheetNum(l.line_no) },
    { key: 'method', header: 'روش', width: 11, align: 'center', render: (l) => METHOD_LABEL[l.method] },
    { key: 'acc', header: 'حساب / بانک چک', width: 20, wrap: true, render: (l) => l.account_title || l.cheque_bank },
    {
      key: 'ref', header: 'شماره چک / مرجع', width: 15, align: 'center', wrap: true,
      render: (l) => (l.cheque_number ? <>{l.cheque_number}{l.sayad_id && <div style={{ fontSize: '7pt' }}>صیاد {l.sayad_id}</div>}</> : l.reference),
    },
    { key: 'due', header: 'سررسید / تاریخ', width: 10, align: 'center', render: (l) => fd(l.cheque_due_date || l.line_date) },
    { key: 'desc', header: 'شرح', width: 24, wrap: true, render: (l) => [l.description, l.cheque_status && CHEQUE_STATUS_LABEL[l.cheque_status]].filter(Boolean).join(' — ') },
    { key: 'amount', header: 'مبلغ (ریال)', width: 15, align: 'num', render: (l) => sheetMoney(l.amount), carry: 'sum', value: (l) => n(l.amount) },
  ];
  return (
    <PrintSheet<VoucherLine> title={VOUCHER_LABEL[v.kind]} onDone={done} company={company(companyName)} columns={columns} rows={v.lines ?? []}
      meta={[<>شماره: <b>{sheetNum(v.voucher_number)}</b></>, <>تاریخ: <b>{fd(v.voucher_date)}</b></>, v.status === 'cancelled' ? <b>ابطال‌شده</b> : '']}
      info={<SheetInfo cols={3} items={[
        { k: receipt ? 'دریافت از' : 'پرداخت به', v: <b>{v.party_code} — {v.party_name}</b> },
        { k: 'شماره سند حسابداری', v: v.journal_number ? sheetNum(v.journal_number) : '—' },
        { k: 'روش‌ها', v: v.methods || '—' },
      ]} note={v.description ? <><b>شرح:</b> {v.description}</> : undefined} />}
      totalLabel="جمع قبض"
      after={<>
        {!!v.allocations?.length && <div className="ps-box"><b>بابت:</b> {v.allocations.map((a) => `فاکتور ${a.invoice_kind === 'sale' ? 'فروش' : 'خرید'} ${sheetNum(a.invoice_number)}، ${sheetMoney(a.amount)} ریال`).join(' | ')}</div>}
        <div className="ps-box"><b>مبلغ به حروف:</b> {amountToPersianWords(n(v.total_amount))}</div>
        <SheetSignatures labels={receipt ? ['پرداخت‌کننده', 'دریافت‌کننده (صندوق)', 'تأییدکننده'] : ['دریافت‌کننده', 'پرداخت‌کننده (صندوق)', 'تأییدکننده']} />
      </>} />
  );
}

type TransferRow = Transfer;
export function TransferPrint({ t, companyName }: { t: Transfer; companyName: string }) {
  const [printing, done] = usePrintRequest();
  if (!printing) return null;
  const columns: SheetColumn<TransferRow>[] = [
    { key: 'src', header: 'از حساب', width: 22, wrap: true, render: (r) => <>{r.source_title} <span style={{ color: '#555' }}>({KIND_LABEL[r.source_kind]})</span></> },
    { key: 'dst', header: 'به حساب', width: 22, wrap: true, render: (r) => <>{r.dest_title} <span style={{ color: '#555' }}>({KIND_LABEL[r.dest_kind]})</span></> },
    { key: 'ref', header: 'شماره مرجع', width: 13, align: 'center', render: (r) => r.reference },
    { key: 'fee', header: 'کارمزد', width: 12, align: 'num', render: (r) => sheetMoney(r.fee) },
    { key: 'amount', header: 'مبلغ (ریال)', width: 15, align: 'num', render: (r) => sheetMoney(r.amount) },
  ];
  return (
    <PrintSheet<TransferRow> title="انتقال وجه داخلی" onDone={done} company={company(companyName)} columns={columns} rows={[t]} totalLabel={false}
      meta={[<>شماره: <b>{sheetNum(t.transfer_number)}</b></>, <>تاریخ: <b>{fd(t.transfer_date)}</b></>, t.status === 'cancelled' ? <b>ابطال‌شده</b> : '']}
      info={t.description ? <div className="ps-box"><b>شرح:</b> {t.description}</div> : undefined}
      after={<>
        <div className="ps-box"><b>مبلغ به حروف:</b> {amountToPersianWords(n(t.amount))}</div>
        <SheetSignatures labels={['درخواست‌کننده', 'خزانه‌دار', 'تأییدکننده']} />
      </>} />
  );
}

type LRow = Liquidity['rows'][number];
export function LiquidityPrint({ data, companyName }: { data: Liquidity; companyName: string }) {
  const [printing, done] = usePrintRequest();
  if (!printing) return null;
  const rows: SheetRow<LRow>[] = (['bank', 'cash', 'petty'] as AccountKind[]).flatMap((k) => {
    const list = data.rows.filter((r) => r.kind === k);
    if (!list.length) return [];
    return [{ $group: k === 'bank' ? 'بانک‌ها' : k === 'cash' ? 'صندوق‌ها' : 'تنخواه‌ها' }, ...list,
      { $subtotal: `مجموع ${KIND_LABEL[k]}`, values: { bal: sheetNum(n(data.totals[k])) } }];
  });
  const columns: SheetColumn<LRow>[] = [
    { key: 'code', header: 'کد', width: 10, align: 'center', render: (r) => <span dir="ltr">{r.code}</span> },
    { key: 'title', header: 'عنوان حساب', width: 40, wrap: true, render: (r) => <>{r.title}{!r.is_active && ' (غیرفعال)'}</> },
    { key: 'who', header: 'بانک / مسئول', width: 28, wrap: true, render: (r) => (r.kind === 'bank' ? r.bank_name : r.custodian_name) },
    { key: 'bal', header: 'مانده (ریال)', width: 22, align: 'num', render: (r) => sheetNum(n(r.balance)) },
  ];
  return (
    <PrintSheet<LRow> title="گزارش نقدینگی" onDone={done} company={company(companyName)} columns={columns} rows={rows} totalLabel={false}
      meta={[<>تا تاریخ: <b>{fd(data.as_of)}</b></>, '', <>جمع کل نقدینگی: <b>{sheetNum(n(data.total))}</b></>]} />
  );
}

export function TurnoverPrint({ data, title, subject, companyName, rows, debitLabel, creditLabel, onDone, party = false }: {
  data: Turnover; title: string; subject: ReactNode; companyName: string; rows: TurnoverRow[]; debitLabel: string; creditLabel: string; onDone: () => void;
  /** گردش حساب شخص: بدون ستون «مرجع» و بدون نمایش حساب */
  party?: boolean;
}) {
  const columns: SheetColumn<TurnoverRow>[] = [
    { key: 'date', header: 'تاریخ', width: 9, align: 'center', render: (r) => fd(r.entry_date) },
    { key: 'doc', header: 'ش. سند', width: 7, align: 'center', render: (r) => <>{sheetNum(r.document_number).replace(/٬/g, '')}{r.status === 'temp' && ' م'}</> },
    { key: 'op', header: 'نوع عملیات', width: 12, wrap: true, render: (r) => r.operation },
    ...(party ? [] : [{ key: 'ref', header: 'مرجع', width: 9, align: 'center', wrap: true, render: (r) => r.reference } as SheetColumn<TurnoverRow>]),
    { key: 'desc', header: 'شرح', width: party ? 33 : 24, wrap: true, render: (r) => r.description || (party ? '' : `${r.account_code} ${r.account_name}`) },
    { key: 'debit', header: debitLabel, width: 11.5, align: 'num', render: (r) => sheetMoney(r.debit), carry: 'sum', value: (r) => n(r.debit) },
    { key: 'credit', header: creditLabel, width: 11.5, align: 'num', render: (r) => sheetMoney(r.credit), carry: 'sum', value: (r) => n(r.credit) },
    { key: 'dir', header: 'تشخیص', width: 5, align: 'center', render: (r) => dir(n(r.balance)), carry: 'balance', value: (r) => n(r.balance), carryRender: dir },
    { key: 'bal', header: 'مانده', width: 12, align: 'num', render: (r) => sheetNum(Math.abs(n(r.balance))), carry: 'balance', value: (r) => n(r.balance), carryRender: (v) => sheetNum(Math.abs(v)) },
  ];
  const open = n(data.opening_balance);
  return (
    <PrintSheet<TurnoverRow> title={title} onDone={onDone} company={company(companyName)} columns={columns} rows={rows}
      meta={[subject, <>از {fd(data.from)} تا {fd(data.to)}</>, <>مانده‌ی پایان: <b>{sheetNum(Math.abs(n(data.closing_balance)))} {data.closing_nature}</b></>]}
      opening={{ values: { debit: 0, credit: 0, dir: open, bal: open } }} totalLabel="جمع گردش دوره" />
  );
}
