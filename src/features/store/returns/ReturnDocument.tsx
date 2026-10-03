import { formatDate } from '@/lib/utils/format';
import type { Return, ReturnKind } from './types';
import { RETURN_KIND } from './types';

const fa = (v: string | number, f = 0) => Number(v).toLocaleString('fa-IR', { maximumFractionDigits: f });

/** محتوای برگشت (فقط‌خواندنی) — مشترک مشاهده و چاپ */
export function ReturnDocument({ kind, r }: { kind: ReturnKind; r: Return }) {
  const K = RETURN_KIND[kind];
  const cell = 'border border-[var(--border-primary)] px-2 py-1';
  return (
    <div className="space-y-3 text-sm">
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-xl border border-[var(--border-primary)] p-3 md:grid-cols-4">
        {[['نوع', K.title], ['شماره برگشت', fa(r.return_number)], ['تاریخ', formatDate(r.return_date)], ['طرف حساب', `${r.party_name} (${r.party_code})`],
          [`شماره ${K.invoice} اصلی`, fa(r.original_invoice_number)], ['تاریخ فاکتور اصلی', formatDate(r.original_invoice_date)],
          ['مالیات بر ارزش افزوده', r.vat_enabled ? 'محاسبه شده' : 'ندارد']].map(([k, v]) => (
          <div key={k}><div className="text-xs text-[var(--text-tertiary)]">{k}</div><div className="font-medium">{v}</div></div>
        ))}
      </div>
      <table className="w-full border-collapse text-xs">
        <thead className="bg-[var(--bg-secondary)]">
          <tr>{['ردیف', 'کد', 'شرح کالا', 'انبار', 'مقدار برگشتی', 'واحد', 'فی برگشت', 'تخفیف', 'مبلغ', 'توضیحات'].map((h) => <th key={h} className={`${cell} text-center font-medium`}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {(r.lines ?? []).map((l) => (
            <tr key={l.line_no}>
              <td className={`${cell} text-center`}>{fa(l.line_no)}</td>
              <td className={cell} dir="ltr">{l.item_code}</td>
              <td className={cell}>{l.item_name}</td>
              <td className={cell}>{l.warehouse_name}</td>
              <td className={`${cell} text-center tabular-nums`}>{fa(l.quantity, 3)}</td>
              <td className={`${cell} text-center`}>{l.unit_name}</td>
              <td className={`${cell} text-left tabular-nums`}>{fa(l.unit_price)}</td>
              <td className={`${cell} text-left tabular-nums`}>{Number(l.discount_amount) ? fa(l.discount_amount) : '—'}</td>
              <td className={`${cell} text-left tabular-nums`}>{fa(l.net_amount)}</td>
              <td className={cell}>{l.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-2">
          {(r.charges ?? []).map((c, i) => (
            <div key={i} className="flex justify-between border-b border-dashed border-[var(--border-primary)] py-0.5 text-xs">
              <span>{c.kind === 'addition' ? 'اضافه' : 'کسر'}: {c.description || '—'}{c.calc_type === 'percentage' && ` (${fa(c.percent, 2)}٪)`}</span><span className="tabular-nums">{fa(c.amount)}</span>
            </div>
          ))}
          {r.description && <div><b>توضیحات:</b> {r.description}</div>}
        </div>
        <table className="w-64 border-collapse text-xs">
          <tbody>
            {[['جمع اقلام برگشتی', r.gross_total], ['تخفیف', r.line_discount_total], ['اضافات', r.additions_total], ['کسورات', r.deductions_total],
              ['مالیات بر ارزش افزوده', r.vat_total], ['مبلغ نهایی برگشت', r.final_amount]].map(([k, v]) => (
              <tr key={k} className={k === 'مبلغ نهایی برگشت' ? 'font-bold' : ''}><td className={cell}>{k}</td><td className={`${cell} text-left tabular-nums`}>{fa(v)}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
