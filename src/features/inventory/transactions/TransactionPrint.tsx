import type { Transaction } from './types';
import { DIRECTION_LABEL, STATUS_LABEL } from './types';

const fmt = (s?: string) => (s === undefined || s === '' ? '' : Number(s).toLocaleString('fa-IR', { maximumFractionDigits: 4 }));

/** فرم چاپی رسید/حواله — فقط هنگام چاپ دیده می‌شود (پوسته‌ی برنامه را print.css پنهان می‌کند) */
export function TransactionPrint({ tx, companyName }: { tx: Transaction; companyName: string }) {
  const money = tx.total_cost !== undefined && !(tx.direction === 'issue' && tx.status === 'draft');
  const lines = tx.lines ?? [];
  const transfer = !!tx.destination_warehouse_name;
  const cell = 'border border-black px-2 py-1';
  return (
    <div className="hidden text-[11pt] text-black print:block" dir="rtl">
      <div className="mb-3 flex items-start justify-between border-b-2 border-black pb-2">
        <div>
          <div className="text-[14pt] font-bold">{companyName}</div>
          <div className="text-[13pt] font-bold">{transfer ? 'حواله‌ی انتقال بین انبارها' : `${DIRECTION_LABEL[tx.direction]} انبار — ${tx.type_title}`}</div>
        </div>
        <div className="text-left text-[10pt] leading-6">
          <div>شماره: {fmt(String(tx.transaction_number))}</div>
          <div>تاریخ: {new Date(tx.document_date).toLocaleDateString('fa-IR')}</div>
          <div>وضعیت: {STATUS_LABEL[tx.status]}</div>
        </div>
      </div>
      <div className="mb-3 grid grid-cols-2 gap-x-6 gap-y-1 text-[10pt]">
        <div>{transfer ? 'انبار مبدأ' : 'انبار'}: {tx.warehouse_name}</div>
        {transfer && <div>انبار مقصد: {tx.destination_warehouse_name}</div>}
        {tx.counterparty_name && <div>طرف مقابل: {tx.counterparty_name}</div>}
        {tx.project_name && <div>پروژه: {tx.project_name}</div>}
        {tx.cost_center_name && <div>مرکز هزینه: {tx.cost_center_name}</div>}
        {tx.description && <div className="col-span-2">شرح: {tx.description}</div>}
      </div>
      <table className="w-full border-collapse text-[10pt]">
        <thead>
          <tr className="bg-gray-100">
            {['ردیف', 'کد', 'شرح کالا', 'واحد', 'مقدار', ...(money ? ['بهای واحد', 'مبلغ'] : []), 'ملاحظات'].map((h) => <th key={h} className={cell}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {lines.map((l) => (
            <tr key={l.id}>
              <td className={`${cell} text-center`}>{fmt(String(l.line_no))}</td>
              <td className={cell} dir="ltr">{l.product_code}</td>
              <td className={cell}>{l.product_name}</td>
              <td className={cell}>{l.unit_name}</td>
              <td className={`${cell} tabular-nums`}>{fmt(l.quantity)}</td>
              {money && <td className={`${cell} tabular-nums`}>{fmt(l.unit_cost)}</td>}
              {money && <td className={`${cell} tabular-nums`}>{fmt(l.total_cost)}</td>}
              <td className={`${cell} text-[9pt]`}>
                {[l.batch_number && `بچ ${l.batch_number}`, l.serials.length > 0 && `سریال: ${l.serials.join('، ')}`, l.description].filter(Boolean).join(' — ')}
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="font-bold">
            <td className={cell} colSpan={4}>جمع (به واحد اصلی)</td>
            <td className={`${cell} tabular-nums`}>{fmt(tx.total_quantity)}</td>
            {money && <td className={cell} />}
            {money && <td className={`${cell} tabular-nums`}>{fmt(tx.total_cost)}</td>}
            <td className={cell} />
          </tr>
        </tfoot>
      </table>
      <div className="mt-12 grid grid-cols-3 gap-6 text-center text-[10pt]">
        {[tx.direction === 'receipt' ? 'تحویل‌دهنده' : 'تحویل‌گیرنده', 'انباردار', 'تأییدکننده'].map((s) => (
          <div key={s} className="border-t border-black pt-1">{s}</div>
        ))}
      </div>
    </div>
  );
}
