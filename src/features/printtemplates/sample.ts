// دادهٔ نمونهٔ پیش‌نمایش قالب‌ساز — با همان سازندهٔ چاپ واقعی (invoicePrintDoc) تا ستون‌ها، برچسب‌ها و جمع‌ها عین چاپ باشد

import { invoicePrintDoc, returnPrintDoc } from '@/features/store/print/builders';
import type { Return, ReturnLine } from '@/features/store/returns/types';
import type { PrintDoc } from '@/features/store/print/DocumentPrintSheets';
import type { Invoice, InvoiceLine } from '@/features/store/invoices/types';
import type { DocType } from './types';
import { DOC_TYPES } from './types';

const ITEMS = [
  ['P-1001', 'پسته اکبری درجه یک', 'کیلوگرم', 2850000], ['P-1002', 'بادام درختی ممتاز', 'کیلوگرم', 1980000],
  ['P-1003', 'گردو ایرانی مغز روشن', 'کیلوگرم', 2240000], ['P-1004', 'کشمش پلویی', 'کیلوگرم', 420000],
  ['P-1005', 'فندق تازه برشته', 'کیلوگرم', 1650000], ['S-2001', 'خدمات بسته‌بندی سفارشی', 'عدد', 150000],
] as const;

/** فاکتور نمونه با n ردیف (چندصفحه‌ای برای دیدن انتقال جمع‌ها) */
export function sampleDoc(docType: 'sale_return' | 'purchase_return', rows: number): PrintDoc<ReturnLine>;
export function sampleDoc(docType: 'sale' | 'purchase' | 'proforma', rows: number): PrintDoc<InvoiceLine>;
export function sampleDoc(docType: DocType, rows: number): PrintDoc<InvoiceLine> | PrintDoc<ReturnLine>;
export function sampleDoc(docType: DocType, rows: number): PrintDoc<InvoiceLine> | PrintDoc<ReturnLine> {
  const lines = Array.from({ length: rows }, (_, i) => {
    const [code, name, unit, price] = ITEMS[i % ITEMS.length];
    const qty = (i % 5) + 1;
    const gross = qty * price;
    const discount = i % 4 === 0 ? Math.round(gross * 0.05) : 0;
    const net = gross - discount;
    const vat = Math.round(net * 0.1);
    return {
      line_no: i + 1, line_type: code.startsWith('S-') ? 'service' as const : 'goods' as const, item_code: code, item_name: name, quantity: String(qty), unit_name: unit, unit_price: String(price),
      gross_amount: String(gross), discount_amount: String(discount), net_amount: String(net), vat_amount: String(vat),
      description: i === 2 ? 'برداشت از انبار مرکزی' : '', length: null, width: null,
    };
  });
  const sum = (k: 'gross_amount' | 'discount_amount' | 'vat_amount' | 'net_amount') => lines.reduce((s, l) => s + Number(l[k]), 0);
  const final = sum('net_amount') + sum('vat_amount');
  const inv = {
    invoice_number: 1024, invoice_date: new Date().toISOString(), settlement_type: 'credit', valid_until: null, supplier_invoice_number: 'F-5531',
    party_name: 'فروشگاه نمونه‌ی ستاره', party_code: '1100012', description: 'تحویل در محل مشتری',
    gross_total: String(sum('gross_amount')), line_discount_total: String(sum('discount_amount')), vat_total: String(sum('vat_amount')),
    additions_total: '0', deductions_total: '0', final_amount: String(final), lines,
  } as unknown as Invoice;
  if (docType === 'sale_return' || docType === 'purchase_return') {
    return returnPrintDoc(docType === 'sale_return' ? 'sale' : 'purchase', {
      ...inv, return_number: 1024, return_date: inv.invoice_date, original_invoice_number: 1001, original_invoice_date: inv.invoice_date,
      lines: lines.map((l) => ({ ...l, warehouse_name: 'انبار مرکزی' })),
    } as unknown as Return, null);
  }
  const kind = docType === 'purchase' ? 'purchase' : docType === 'proforma' ? 'proforma' : 'sale';
  const doc = invoicePrintDoc(kind, inv, {
    national_id: '10320654789', economic_code: '411111111111', phone: '021-88776655', postal_code: '1965843311',
    address: 'تهران، خیابان ولیعصر، پلاک ۱۲۰', party_type: 'legal',
  } as never, kind === 'sale' ? final + 12500000 : null);
  return { ...doc, title: DOC_TYPES.find((d) => d.key === docType)?.label ?? doc.title };
}
