import type { ShiftReport } from './types';

const fa = (v: string | number | null | undefined) => Number(v || 0).toLocaleString('fa-IR');

/** چاپ گزارش Z شیفت روی کاغذ ۸ سانتی (قاب جدا، اندازه‌ی دقیق) */
export function printZReport(r: ShiftReport, company: string) {
  const frame = document.createElement('iframe');
  frame.style.cssText = 'position:fixed;left:-10000px;top:0;width:80mm;height:10px;border:0';
  document.body.appendChild(frame);
  const d = frame.contentDocument!;
  const row = (k: string, v: string) => `<div class="r"><span>${k}</span><b>${v}</b></div>`;
  const diff = r.difference === null ? '' : row(Number(r.difference) < 0 ? 'کسری' : Number(r.difference) > 0 ? 'اضافه' : 'تطابق', fa(Math.abs(Number(r.difference))));
  d.open();
  d.write(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>
    @page { size: 80mm 160mm; margin: 3mm; } body { margin: 0; font: 9pt Vazirmatn, Tahoma, sans-serif; color: #111; }
    h1 { font-size: 11pt; text-align: center; margin: 0 0 2mm; } .c { text-align: center; } .dash { border-top: 1px dashed #111; margin: 2mm 0; }
    .r { display: flex; justify-content: space-between; padding: .4mm 0; } b { font-feature-settings: "tnum"; }
  </style></head><body>
    <h1>${company}</h1><div class="c">گزارش Z — ${r.register_name}</div>
    <div class="c">${new Date(r.shift.opened_at).toLocaleString('fa-IR')}${r.shift.closed_at ? ' تا ' + new Date(r.shift.closed_at).toLocaleTimeString('fa-IR') : ''}</div>
    <div class="dash"></div>
    ${row('تعداد فروش', fa(r.sales_count))}${row('جمع فروش', fa(r.total))}
    <div class="dash"></div>
    ${row('نقد', fa(r.cash))}${row('کارت', fa(r.card))}${row('نسیه', fa(r.credit))}${row('باقی‌مانده‌ی داده‌شده', fa(r.change))}${Number(r.refunds) > 0 ? row(`استرداد برگشت‌ها (${fa(r.returns_count)})`, fa(r.refunds)) : ''}
    <div class="dash"></div>
    ${row('موجودی اول شیفت', fa(r.shift.opening_float))}
    ${Number(r.cash_movements_in) > 0 ? row('دریافت نقد مرتبط با شیفت', fa(r.cash_movements_in)) : ''}
    ${Number(r.cash_movements_out) > 0 ? row('پرداخت نقد مرتبط با شیفت', fa(r.cash_movements_out)) : ''}
    ${row('نقد مورد انتظار', fa(r.expected_cash))}
    ${r.shift.counted_cash !== null ? row('نقد شمارش‌شده', fa(r.shift.counted_cash)) : ''}${diff}
    ${r.shift.note ? `<div class="dash"></div><div>${r.shift.note.replace(/</g, '&lt;')}</div>` : ''}
    <div class="dash"></div><div class="c">امضای صندوقدار ............ امضای مدیر ............</div>
  </body></html>`);
  d.close();
  frame.contentWindow!.focus();
  frame.contentWindow!.print();
  window.setTimeout(() => frame.remove(), 500);
}
