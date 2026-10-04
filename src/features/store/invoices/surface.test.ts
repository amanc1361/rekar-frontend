import { describe, expect, it } from 'vitest';
import { invoicePrintDoc } from '@/features/store/print/builders';
import type { Invoice, InvoiceLine } from './types';
import { surfaceQuantity } from './SurfaceDimensions';

describe('surfaceQuantity — مقدار = طول × عرض (دقت ۴ رقم، بدون Floating Point)', () => {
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

describe('چاپ فاکتور فروش — ستون‌های طول و عرض فقط برای ردیف سطحی', () => {
  const headers = (kind: 'sale' | 'purchase', lines: InvoiceLine[]) => invoicePrintDoc(kind, invoice(lines), null, null).columns.map((c) => c.header);
  const widths = (kind: 'sale' | 'purchase', lines: InvoiceLine[]) => invoicePrintDoc(kind, invoice(lines), null, null).columns.reduce((s, c) => s + c.width, 0);
  it('فروش با ابعاد ← طول و عرض پیش از مقدار، جمع عرض‌ها ۱۰۰', () => {
    const l = [line({ length: '2.4', width: '1.2' }), line({ line_no: 2, unit_name: 'عدد', quantity: '3' })];
    const h = headers('sale', l);
    expect(h.indexOf('طول')).toBe(h.indexOf('مقدار') - 2);
    expect(h.indexOf('عرض')).toBe(h.indexOf('مقدار') - 1);
    expect(widths('sale', l)).toBe(100);
    expect(invoicePrintDoc('sale', invoice(l), null, null).receiptLines[0].qtyText).toContain('×');
  });
  it('فروش بدون ابعاد و خرید ← همان ستون‌های قبلی', () => {
    const before = ['ردیف', 'کد', 'شرح کالا/خدمت', 'مقدار', 'واحد', 'فی', 'تخفیف', 'مبلغ', 'توضیحات'];
    expect(headers('sale', [line({})])).toEqual(before);
    expect(headers('purchase', [line({ length: '2.4', width: '1.2' })])).toEqual(before);
    expect(widths('sale', [line({})])).toBe(100);
  });
});
