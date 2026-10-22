import { formatDate } from '@/lib/utils/format';
import type { Invoice, InvoiceKind } from './types';
import { SETTLEMENT_LABEL, TAX_STATUS_LABEL } from './types';

const money = (v: string) => Number(v).toLocaleString('fa-IR');
const qty = (v: string) => Number(v).toLocaleString('fa-IR', { maximumFractionDigits: 4 });

/** محتوای فاکتور (فقط‌خواندنی) — مشترک صفحه‌ی مشاهده و چاپ خرید و فروش */
export function InvoiceDocument({ kind, inv }: { kind: InvoiceKind; inv: Invoice }) {
  const charges = inv.charges ?? [];
  const cell = 'border border-[var(--border-primary)] px-2 py-1.5';
  return (
    <div className="space-y-4 text-sm">
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 rounded-xl border border-[var(--border-primary)] p-4 md:grid-cols-4">
        {[
          ['شماره', inv.invoice_number.toLocaleString('fa-IR')], ['تاریخ', formatDate(inv.invoice_date)],
          ...(kind === 'proforma' ? [] : [['سررسید', inv.due_date ? formatDate(inv.due_date) : 'تعیین نشده']]),
          kind === 'purchase' ? ['شماره فاکتور فروشنده', inv.supplier_invoice_number || '—']
            : kind === 'proforma' ? ['معتبر تا', formatDate(inv.valid_until ?? '')]
            : ['سامانه مودیان', inv.send_to_taxpayer_system ? TAX_STATUS_LABEL[inv.tax_status || 'ready'] : 'ارسال نمی‌شود'],
          ['نوع تسویه', SETTLEMENT_LABEL[inv.settlement_type]],
          ['طرف حساب', `${inv.party_name} (${inv.party_code})`], ['مالیات بر ارزش افزوده', inv.vat_enabled ? 'محاسبه شده' : 'ندارد'],
        ].map(([k, v]) => (
          <div key={k} className={k === 'طرف حساب' ? 'col-span-2' : ''}>
            <div className="text-xs text-[var(--text-tertiary)]">{k}</div><div className="font-medium">{v}</div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-xs">
          <thead className="bg-[var(--bg-secondary)]">
            <tr>{['#', 'نوع', 'کد', 'شرح کالا / خدمت', ...(kind === 'proforma' ? [] : ['انبار']), 'مقدار', 'واحد', 'فی', 'ناخالص', 'تخفیف', 'خالص', 'شرح ردیف'].map((h) => <th key={h} className={`${cell} text-start font-medium`}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {(inv.lines ?? []).map((l) => (
              <tr key={l.line_no}>
                <td className={cell}>{l.line_no.toLocaleString('fa-IR')}</td>
                <td className={cell}>{l.line_type === 'goods' ? 'کالا' : 'خدمت'}</td>
                <td className={cell} dir="ltr">{l.item_code}</td>
                <td className={cell}>{l.item_name}</td>
                {kind !== 'proforma' && <td className={cell}>{l.warehouse_name || '—'}</td>}
                <td className={`${cell} tabular-nums`}>{qty(l.quantity)}</td>
                <td className={cell}>{l.unit_name}</td>
                <td className={`${cell} tabular-nums`}>{money(l.unit_price)}</td>
                <td className={`${cell} tabular-nums`}>{money(l.gross_amount)}</td>
                <td className={`${cell} tabular-nums`}>{Number(l.discount_amount) ? `${money(l.discount_amount)} (${Number(l.discount_percent).toLocaleString('fa-IR', { maximumFractionDigits: 2 })}٪)` : '—'}</td>
                <td className={`${cell} font-medium tabular-nums`}>{money(l.net_amount)}</td>
                <td className={cell}>{l.description || ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 md:grid-cols-[1fr_20rem]">
        <div className="space-y-3">
          {(['addition', 'deduction'] as const).map((k) => charges.some((c) => c.kind === k) && (
            <div key={k}>
              <div className="mb-1 text-xs font-semibold text-[var(--text-secondary)]">{k === 'addition' ? 'اضافات' : 'سایر کسورات'}</div>
              {charges.filter((c) => c.kind === k).map((c, i) => (
                <div key={i} className="flex justify-between border-b border-dashed border-[var(--border-primary)] py-1 text-xs">
                  <span>{c.description}{c.calc_type === 'percentage' && ` (${Number(c.percent).toLocaleString('fa-IR')}٪)`}</span>
                  <span className="tabular-nums">{money(c.amount)}</span>
                </div>
              ))}
            </div>
          ))}
          {inv.description && <div><div className="mb-1 text-xs font-semibold text-[var(--text-secondary)]">توضیحات</div><p className="whitespace-pre-wrap">{inv.description}</p></div>}
        </div>
        <div className="space-y-1.5 rounded-xl border border-[var(--border-primary)] p-3">
          {[
            ['جمع کالا و خدمات', inv.gross_total], ['جمع تخفیف', inv.line_discount_total], ['جمع خالص ردیف‌ها', inv.lines_net_total],
            ['جمع اضافات', inv.additions_total], ['جمع کسورات', inv.deductions_total], ['مالیات بر ارزش افزوده', inv.vat_total],
          ].map(([k, v]) => <div key={k} className="flex justify-between text-xs"><span className="text-[var(--text-secondary)]">{k}</span><span className="tabular-nums">{money(v)}</span></div>)}
          <div className="flex justify-between border-t border-[var(--border-primary)] pt-2 font-bold"><span>مبلغ نهایی</span><span className="tabular-nums">{money(inv.final_amount)}</span></div>
        </div>
      </div>
    </div>
  );
}
