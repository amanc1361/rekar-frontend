import { describe, expect, it } from 'vitest';
import { invoicePrintDoc } from '@/features/store/print/builders';
import type { Invoice, InvoiceLine } from './types';
import { surfaceQuantity } from './SurfaceDimensions';

describe('surfaceQuantity — مقدار = طول × عرض (دقت ۴ رقم، بدون Floating Point)', () => {
  it('پنج بنر یک در دو، ده مترمربع', () => expect(surfaceQuantity('1', '2', '5')).toBe('10'));
  it('تعداد با ارقام فارسی', () => expect(surfaceQuantity('۱', '۲', '۵')).toBe('10'));
  it('گرد کردن پس از ضرب تعداد', () => expect(surfaceQuantity('1.25', '0.333', '5')).toBe('2.0813'));
  it('تعداد باید صحیح و مثبت باشد', () => {
    for (const count of ['', '0', '-1', '1.5', 'abc']) expect(surfaceQuantity('1', '2', count)).toBe('');
  });
  it('مترمربع اعشاری', () => expect(surfaceQuantity('2.4', '1.2')).toBe('2.88'));
  it('سانتی‌مترمربع صحیح', () => expect(surfaceQuantity('120', '80')).toBe('9600'));
  it('گرد کردن نیم به بالا مثل سرور', () => expect(surfaceQuantity('1.25', '0.333')).toBe('0.4163'));
  it('دقت بالا بدون خطای ممیز شناور', () => expect(surfaceQuantity('0.1', '0.2')).toBe('0.02'));
  it('رقم فارسی و ممیز فارسی', () => expect(surfaceQuantity('۲٫۴', '۱٫۲')).toBe('2.88'));
  it('ورودی ناقص یا صفر ← بی‌مقدار', () => {
    expect(surfaceQuantity('', '1.2')).toBe('');
    expect(surfaceQuantity('0', '3')).toBe('');
    expect(surfaceQuantity('abc', '3')).toBe('');
  });
});

const line = (over: Partial<InvoiceLine>): InvoiceLine => ({
  line_no: 1, line_type: 'goods', variant_id: 'v', warehouse_id: 'w', warehouse_name: 'مرکزی', unit_id: 'u', service_id: null, item_code: 'K1',
  item_name: 'سنگ', unit_name: 'مترمربع', quantity: '2.88', unit_price: '1000000', discount_percent: '0', discount_amount: '0', gross_amount: '2880000',
  net_amount: '2880000', allocated_charges: '0', vat_rate: '0', vat_amount: '0', description: '', ...over,
});
const invoice = (lines: InvoiceLine[]) => ({ invoice_number: 1, invoice_date: '2026-10-04', party_name: 'مشتری', party_code: '1', settlement_type: 'credit',
  final_amount: '2880000', gross_total: '2880000', line_discount_total: '0', vat_total: '0', additions_total: '0', deductions_total: '0', description: '', lines }) as unknown as Invoice;

describe('چاپ فاکتور — ستون‌های رسمی؛ ابعاد ردیف سطحی زیر شرح کالا', () => {
  const doc = (kind: 'sale' | 'purchase', lines: InvoiceLine[]) => invoicePrintDoc(kind, invoice(lines), null, null);
  const headers = (kind: 'sale' | 'purchase', lines: InvoiceLine[]) => doc(kind, lines).columns.map((c) => c.header);
  const official = ['ردیف', 'کد', 'شرح کالا / خدمات', 'مقدار', 'واحد', 'فی', 'مبلغ', 'تخفیف', 'مالیات و عوارض', 'جمع کل'];
  const text = (n: unknown): string => {
    if (n === null || n === undefined || typeof n === 'boolean') return '';
    if (typeof n === 'string' || typeof n === 'number') return String(n);
    if (Array.isArray(n)) return n.map(text).join(' ');
    const p = (n as { props?: { children?: unknown } }).props;
    return p ? text(p.children) : '';
  };
  it('فروش و خرید: ستون‌های رسمی یکسان، جمع عرض‌ها ۱۰۰', () => {
    expect(headers('sale', [line({})])).toEqual(official);
    expect(headers('purchase', [line({})])).toEqual(official);
    expect(doc('sale', [line({})]).columns.reduce((s, c) => s + c.width, 0)).toBe(100);
  });
  it('ردیف سطحی: ابعاد زیر شرح کالا و در فیش «طول × عرض = مقدار»', () => {
    const d = doc('sale', [line({ length: '1', width: '2', piece_count: '5', quantity: '10' }), line({ line_no: 2, unit_name: 'عدد', quantity: '3' })]);
    const desc = d.columns[2];
    expect(text(desc.render(d.rows[0], 0))).toContain('ابعاد ۱ در ۲، ۵ عدد');
    expect(d.receiptLines[0].qtyText).toContain('۵ عدد');
    expect(d.receiptLines[0].qtyText).toContain('۱۰');
    expect(text(desc.render(d.rows[1], 1))).not.toContain('ابعاد');
    expect(d.receiptLines[0].qtyText).toContain('×');
  });
  it('جمع ستون‌های مبلغی زیر خودشان؛ مانده‌ی حساب فقط فاکتور فروش', () => {
    const d = doc('sale', [line({ vat_amount: '100' })]);
    const total = d.columns.find((c) => c.header === 'جمع کل')!;
    expect(total.sum?.(d.rows[0])).toBe(2880100);
    expect(invoicePrintDoc('sale', invoice([line({})]), null, 5_000_000).balance).toEqual({ prev: 5_000_000 - 2_880_000, after: 5_000_000 });
    expect(invoicePrintDoc('purchase', invoice([line({})]), null, 5_000_000).balance).toBeNull();
  });
});
