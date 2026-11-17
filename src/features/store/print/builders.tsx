import type { Party } from '@/features/store/parties/types';
import type { Invoice, InvoiceKind, InvoiceLine } from '@/features/store/invoices/types';
import { KIND } from '@/features/store/invoices/types';
import type { Return, ReturnKind, ReturnLine } from '@/features/store/returns/types';
import { RETURN_KIND } from '@/features/store/returns/types';
import { formatDate } from '@/lib/utils/format';
import { faNum as fa, type PrintDoc, type PrintParty } from './DocumentPrintSheets';

const n = Number;

function partyOf(role: string, name: string, code: string, p: Party | null): PrintParty {
  return {
    role, name, code, idLabel: p?.legal_kind === 'legal' ? 'شناسه‌ی ملی' : 'کد ملی',
    nationalId: p?.national_id ?? '', economicCode: p?.economic_code ?? '', phone: p?.mobile || p?.phone || '', postalCode: p?.postal_code ?? '',
    address: p?.address ? [p.province_name, p.city_name, p.address].filter(Boolean).join('، ') : '',
  };
}

/**
 * فاکتور خرید/فروش و پیش‌فاکتور. ستون‌ها: ردیف، کد، شرح کالا/خدمت، مقدار، واحد، فی، تخفیف، مبلغ، توضیحات.
 * آمار: جمع کالا و خدمات، تخفیف، مالیات، اضافات، سایر کسورات، جمع فاکتور، مانده‌ی قبلی، قابل پرداخت
 * (مانده‌ی قبلی = مانده‌ی فعلی از Accounting منهای اثر همین فاکتور؛ پیش‌فاکتور اثری ندارد ← سطر مانده نیست).
 */
export function invoicePrintDoc(kind: InvoiceKind, inv: Invoice, party: Party | null, currentBalance: number | null): PrintDoc<InvoiceLine> {
  const final = n(inv.final_amount);
  // مانده‌ی حساب فقط در فاکتور فروش (مانده‌ی فعلی منهای اثر همین فاکتور = مانده‌ی پیش از فاکتور)
  const balance = kind === 'sale' && currentBalance !== null ? { prev: currentBalance - final, after: currentBalance } : null;
  const meta = [
    ...(kind === 'proforma' && inv.valid_until ? [{ k: 'معتبر تا', v: formatDate(inv.valid_until) }] : []),
    ...(kind === 'purchase' && inv.supplier_invoice_number ? [{ k: 'شماره فاکتور فروشنده', v: inv.supplier_invoice_number }] : []),
  ];
  return {
    title: KIND[kind].title, number: inv.invoice_number, date: inv.invoice_date, meta,
    party: partyOf(KIND[kind].party, inv.party_name, inv.party_code, party),
    columns: lineColumns<InvoiceLine>((l) => (l.length && l.width ? `ابعاد ${fa(l.length, 4)} در ${fa(l.width, 4)}، ${fa(l.piece_count ?? '1')} عدد` : '')),
    rows: inv.lines ?? [],
    variantAttributes: (l) => l.variant_attributes ?? [],
    rowText: (l) => `${l.item_name} ${l.description}`,
    rowAmount: (l) => n(l.net_amount) + n(l.vat_amount),
    receiptLines: (inv.lines ?? []).map((l) => ({ name: l.item_name, qtyText: `${l.length && l.width ? `${fa(l.length, 4)} × ${fa(l.width, 4)} × ${fa(l.piece_count ?? '1')} عدد = ` : ''}${fa(l.quantity, 4)} ${l.unit_name}`, price: n(l.unit_price), amount: n(l.net_amount), discount: n(l.discount_amount) })),
    totals: [
      { k: 'جمع کالا و خدمات', v: fa(inv.gross_total) }, { k: 'تخفیف', v: fa(inv.line_discount_total) }, { k: 'مالیات و عوارض ارزش افزوده', v: fa(inv.vat_total) },
      { k: 'اضافات', v: fa(inv.additions_total) }, { k: 'کسورات', v: fa(inv.deductions_total) },
      { k: 'جمع فاکتور', v: fa(final), strong: true },
      ...(balance && balance.prev !== 0 ? [{
        k: `مانده جهت تسویه${balance.after === 0 ? '' : ` (${balance.after > 0 ? 'بدهکار' : 'بستانکار'})`}`,
        v: fa(Math.abs(balance.after)), strong: true,
      }] : []),
    ],
    finalAmount: final, description: inv.description, balance,
  };
}

/** ستون‌های رسمی ردیف‌های فاکتور/برگشت: جمع ستون‌های مبلغی زیر خودشان */
function lineColumns<L extends { line_no: number; item_code: string; item_name: string; quantity: string; unit_name: string; unit_price: string;
  gross_amount: string; discount_amount: string; net_amount: string; vat_amount: string; description: string }>(extra: (l: L) => string, qtyHeader = 'مقدار'): PrintDoc<L>['columns'] {
  return [
    { key: 'line', header: 'ردیف', width: 4.5, align: 'center', render: (l) => fa(l.line_no) },
    { key: 'code', header: 'کد', width: 8, align: 'center', render: (l) => <span dir="ltr">{l.item_code}</span> },
    {
      key: 'description', header: 'شرح کالا / خدمات', width: 25, wrap: true,
      render: (l) => {
        const sub = [extra(l), l.description].filter(Boolean).join(' — ');
        return <>{l.item_name}{sub && <div style={{ fontSize: '.9em', color: '#444', lineHeight: 1.35 }}>{sub}</div>}</>;
      },
    },
    { key: 'quantity', header: qtyHeader, width: 7, align: 'center', render: (l) => fa(l.quantity, 4) },
    { key: 'unit', header: 'واحد', width: 7, align: 'center', wrap: true, render: (l) => l.unit_name },
    { key: 'price', header: 'فی', width: 9.5, align: 'left', render: (l) => fa(l.unit_price) },
    { key: 'gross', header: 'مبلغ', width: 10.5, align: 'left', render: (l) => fa(l.gross_amount), sum: (l) => n(l.gross_amount) },
    { key: 'discount', header: 'تخفیف', width: 8.5, align: 'left', render: (l) => (n(l.discount_amount) ? fa(l.discount_amount) : ''), sum: (l) => n(l.discount_amount) },
    { key: 'vat', header: 'مالیات و عوارض', width: 9.5, align: 'left', render: (l) => (n(l.vat_amount) ? fa(l.vat_amount) : ''), sum: (l) => n(l.vat_amount) },
    { key: 'total', header: 'جمع کل', width: 11.5, align: 'left', render: (l) => fa(n(l.net_amount) + n(l.vat_amount)), sum: (l) => n(l.net_amount) + n(l.vat_amount) },
  ];
}

/** برگشت از خرید/فروش (با ستون انبار و شماره/تاریخ فاکتور اصلی) */
export function returnPrintDoc(kind: ReturnKind, r: Return, party: Party | null): PrintDoc<ReturnLine> {
  const K = RETURN_KIND[kind];
  const final = n(r.final_amount);
  return {
    title: K.title, number: r.return_number, date: r.return_date,
    meta: [{ k: `${K.invoice} اصلی`, v: `${fa(r.original_invoice_number)} — ${formatDate(r.original_invoice_date)}` }],
    party: partyOf(kind === 'sale' ? 'خریدار' : 'فروشنده', r.party_name, r.party_code, party),
    columns: lineColumns<ReturnLine>((l) => l.warehouse_name ? `انبار ${l.warehouse_name}` : '', 'مقدار برگشتی'),
    rows: r.lines ?? [],
    variantAttributes: (l) => l.variant_attributes ?? [],
    rowText: (l) => `${l.item_name} ${l.description}`,
    rowAmount: (l) => n(l.net_amount) + n(l.vat_amount),
    receiptLines: (r.lines ?? []).map((l) => ({ name: l.item_name, qtyText: `${fa(l.quantity, 3)} ${l.unit_name}`, price: n(l.unit_price), amount: n(l.net_amount), discount: n(l.discount_amount) })),
    totals: [
      { k: 'جمع اقلام برگشتی', v: fa(r.gross_total) }, { k: 'تخفیف', v: fa(r.line_discount_total) }, { k: 'اضافات', v: fa(r.additions_total) },
      { k: 'کسورات', v: fa(r.deductions_total) }, { k: 'مالیات و عوارض ارزش افزوده', v: fa(r.vat_total) }, { k: 'مبلغ نهایی برگشت', v: fa(final), strong: true },
    ],
    finalAmount: final, description: r.description,
  };
}
