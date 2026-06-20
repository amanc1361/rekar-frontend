/**
 * صفحه‌بندی فاکتور فروش / خرید برای چاپ
 *
 * طرح:
 *   صفحه ۱: Header + اطلاعات طرف معامله + جدول سطرها
 *   صفحات میانی: Header (کوچک‌تر) + جدول سطرها (با «نقل از قبل»)
 *   صفحه آخر: Header + جدول + جمع کل + امضاها + footer
 *
 * Capacities:
 *   - صفحه اول: ~۱۴ (header کامل + customer block سنگین)
 *   - صفحات میانی: ~۲۲
 *   - صفحه آخر: ~۱۲ (پس از فضای جمع‌بندی + امضاها)
 */
import { paginate } from './paginate';

export type InvoiceLineLike = {
  id: string;
  line_no: number;
  quantity: string | number;
  unit_price: string | number;
  discount_amount: string | number;
  tax_amount: string | number;
  line_total: string | number;
  description?: string;
};

export type InvoiceLineTotals = {
  quantity: number;
  subtotal: number; // قبل از تخفیف/مالیات (quantity * unit_price)
  discount: number;
  tax: number;
  total: number; // جمع نهایی سطرها
};

export type InvoicePage<L extends InvoiceLineLike> = {
  rows: L[];
  startIndex: number;
  carryFromPrev: InvoiceLineTotals;
  pageTotals: InvoiceLineTotals;
  carryToNext: InvoiceLineTotals;
  isFirst: boolean;
  isLast: boolean;
};

const ZERO: InvoiceLineTotals = {
  quantity: 0,
  subtotal: 0,
  discount: 0,
  tax: 0,
  total: 0,
};

function n(v: string | number): number {
  const x = Number(v);
  return Number.isFinite(x) ? x : 0;
}

function rowCost(line: InvoiceLineLike): number {
  const descLen = (line.description || '').length;
  if (descLen > 80) return 1.5;
  if (descLen > 40) return 1.2;
  return 1;
}

function sumLines(lines: InvoiceLineLike[]): InvoiceLineTotals {
  return lines.reduce<InvoiceLineTotals>((acc, l) => {
    const q = n(l.quantity);
    const up = n(l.unit_price);
    return {
      quantity: acc.quantity + q,
      subtotal: acc.subtotal + q * up,
      discount: acc.discount + n(l.discount_amount),
      tax: acc.tax + n(l.tax_amount),
      total: acc.total + n(l.line_total),
    };
  }, { ...ZERO });
}

function addTotals(a: InvoiceLineTotals, b: InvoiceLineTotals): InvoiceLineTotals {
  return {
    quantity: a.quantity + b.quantity,
    subtotal: a.subtotal + b.subtotal,
    discount: a.discount + b.discount,
    tax: a.tax + b.tax,
    total: a.total + b.total,
  };
}

export function paginateInvoice<L extends InvoiceLineLike>(
  lines: L[],
  opts: {
    firstPageCapacity?: number;
    middlePageCapacity?: number;
    lastPageCapacity?: number;
  } = {},
): InvoicePage<L>[] {
  const firstPageCapacity = opts.firstPageCapacity ?? 14;
  const middlePageCapacity = opts.middlePageCapacity ?? 22;
  const lastPageCapacity = opts.lastPageCapacity ?? 12;

  const pages = paginate(lines, {
    rowCost,
    firstPageCapacity,
    middlePageCapacity,
    lastPageCapacity,
  });

  let carry: InvoiceLineTotals = { ...ZERO };
  return pages.map<InvoicePage<L>>((p, i) => {
    const carryFromPrev = carry;
    const pageTotals = sumLines(p.rows);
    const carryToNext = addTotals(carryFromPrev, pageTotals);
    carry = carryToNext;
    return {
      rows: p.rows,
      startIndex: p.startIndex,
      carryFromPrev,
      pageTotals,
      carryToNext,
      isFirst: i === 0,
      isLast: i === pages.length - 1,
    };
  });
}

export const INVOICE_TOTALS_ZERO = ZERO;
