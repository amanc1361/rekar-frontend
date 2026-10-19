'use client';

// چاپ رسید/حواله/انتقال انبار روی قالب واحد (PrintSheet): مشخصات سند صفحه‌ی اول، نقل جمع مبلغ، جمع مقدار و امضاها صفحه‌ی آخر
import { PrintSheet, SheetInfo, SheetSignatures, sheetMoney, sheetNum, usePrintRequest, type SheetColumn } from '@/components/print/sheet/PrintSheet';
import type { Transaction } from './types';
import { DIRECTION_LABEL, STATUS_LABEL } from './types';

type Line = NonNullable<Transaction['lines']>[number];
const q = (s?: string) => (s === undefined || s === '' ? '' : sheetNum(Number(s), 4));
const n = (s?: string) => Number(s ?? 0) || 0;

export function TransactionPrint({ tx, companyName }: { tx: Transaction; companyName: string }) {
  const [printing, done] = usePrintRequest();
  if (!printing) return null;
  const money = tx.total_cost !== undefined && !(tx.direction === 'issue' && tx.status === 'draft');
  const transfer = !!tx.destination_warehouse_name;
  const columns: SheetColumn<Line>[] = [
    { key: 'no', header: 'ردیف', width: 5, align: 'center', render: (l) => sheetNum(l.line_no) },
    { key: 'code', header: 'کد کالا', width: 11, align: 'center', render: (l) => <span dir="ltr">{l.product_code}</span> },
    { key: 'name', header: 'شرح کالا', width: money ? 25 : 34, wrap: true, render: (l) => l.product_name },
    { key: 'unit', header: 'واحد', width: 7, align: 'center', render: (l) => l.unit_name },
    { key: 'qty', header: 'مقدار', width: 9, align: 'num', render: (l) => q(l.quantity) },
    ...(money ? [
      { key: 'fi', header: 'فی', width: 11, align: 'num' as const, render: (l: Line) => sheetMoney(n(l.unit_cost)) },
      { key: 'amount', header: 'مبلغ', width: 13, align: 'num' as const, render: (l: Line) => sheetMoney(n(l.total_cost)), carry: 'sum' as const, value: (l: Line) => n(l.total_cost) },
    ] : []),
    {
      key: 'note', header: 'ملاحظات', width: money ? 19 : 34, wrap: true,
      render: (l) => [l.batch_number && `بچ ${l.batch_number}`, l.serials.length > 0 && `سریال: ${l.serials.join('، ')}`, l.description].filter(Boolean).join(' — '),
    },
  ];
  const title = transfer ? 'حواله‌ی انتقال بین انبارها' : `${DIRECTION_LABEL[tx.direction]} انبار — ${tx.type_title}`;
  return (
    <PrintSheet<Line> title={title} onDone={done} columns={columns} rows={tx.lines ?? []}
      company={companyName ? { name: companyName } : undefined}
      meta={[<>شماره: <b>{sheetNum(tx.transaction_number)}</b></>, <>تاریخ: <b>{new Date(tx.document_date).toLocaleDateString('fa-IR')}</b></>, <>وضعیت: <b>{STATUS_LABEL[tx.status]}</b></>]}
      info={<SheetInfo cols={3} items={[
        { k: transfer ? 'انبار مبدأ' : 'انبار', v: tx.warehouse_name },
        ...(transfer ? [{ k: 'انبار مقصد', v: tx.destination_warehouse_name }] : []),
        ...(tx.counterparty_name ? [{ k: 'طرف مقابل', v: tx.counterparty_name }] : []),
        ...(tx.project_name ? [{ k: 'پروژه', v: tx.project_name }] : []),
        ...(tx.cost_center_name ? [{ k: 'مرکز هزینه', v: tx.cost_center_name }] : []),
      ]} note={tx.description ? <><b>شرح:</b> {tx.description}</> : undefined} />}
      totalLabel={money ? 'جمع مبلغ' : false}
      after={<>
        <div className="ps-box"><b>جمع مقدار (به واحد اصلی):</b> {q(tx.total_quantity)}</div>
        <SheetSignatures labels={[tx.direction === 'receipt' ? 'تحویل‌دهنده' : 'تحویل‌گیرنده', 'انباردار', 'تأییدکننده']} />
      </>} />
  );
}
