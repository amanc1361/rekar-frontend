import type { Party } from '@/features/store/parties/types';
import type { Invoice, InvoiceKind, InvoiceLine } from '@/features/store/invoices/types';
import { KIND, SETTLEMENT_LABEL } from '@/features/store/invoices/types';
import type { Return, ReturnKind, ReturnLine } from '@/features/store/returns/types';
import { RETURN_KIND } from '@/features/store/returns/types';
import { formatDate } from '@/lib/utils/format';
import { balanceText, faNum as fa, type PrintDoc, type PrintParty } from './DocumentPrintSheets';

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
  // فاکتور فروش با ردیف سطحی: ستون‌های طول و عرض (فقط در همین حالت؛ بقیه‌ی اسناد بدون تغییر)
  const dims = kind === 'sale' && (inv.lines ?? []).some((l) => l.length && l.width);
  const dimText = (l: InvoiceLine) => (l.length && l.width ? `${fa(l.length, 4)} × ${fa(l.width, 4)} = ` : '');
  const effect = kind === 'sale' ? final : kind === 'purchase' ? -final : 0;
  const prev = currentBalance === null || kind === 'proforma' ? null : currentBalance - effect;
  const meta = [
    ...(kind === 'proforma' && inv.valid_until ? [{ k: 'معتبر تا', v: formatDate(inv.valid_until) }] : []),
    { k: 'نوع تسویه', v: SETTLEMENT_LABEL[inv.settlement_type] },
    ...(kind === 'purchase' && inv.supplier_invoice_number ? [{ k: 'شماره فاکتور فروشنده', v: inv.supplier_invoice_number }] : []),
  ];
  return {
    title: KIND[kind].title, number: inv.invoice_number, date: inv.invoice_date, meta,
    party: partyOf(KIND[kind].party, inv.party_name, inv.party_code, party),
    columns: [
      { header: 'ردیف', width: 6, align: 'center', render: (l) => fa(l.line_no) },
      { header: 'کد', width: 10, align: 'center', render: (l) => <span dir="ltr">{l.item_code}</span> },
      { header: 'شرح کالا/خدمت', width: dims ? 19 : 24, render: (l) => l.item_name },
      ...(dims ? [
        { header: 'طول', width: 6, align: 'center' as const, render: (l: InvoiceLine) => (l.length ? fa(l.length, 4) : '—') },
        { header: 'عرض', width: 6, align: 'center' as const, render: (l: InvoiceLine) => (l.width ? fa(l.width, 4) : '—') },
      ] : []),
      { header: 'مقدار', width: 8, align: 'center', render: (l) => fa(l.quantity, 4) },
      { header: 'واحد', width: 8, align: 'center', render: (l) => l.unit_name },
      { header: 'فی', width: 11, align: 'left', render: (l) => fa(l.unit_price) },
      { header: 'تخفیف', width: 9, align: 'left', render: (l) => (n(l.discount_amount) ? fa(l.discount_amount) : '—') },
      { header: 'مبلغ', width: 12, align: 'left', carry: true, render: (l) => fa(l.net_amount) },
      { header: 'توضیحات', width: dims ? 5 : 12, render: (l) => l.description },
    ],
    rows: inv.lines ?? [],
    rowText: (l) => `${l.item_name} ${l.description}`,
    rowAmount: (l) => n(l.net_amount),
    receiptLines: (inv.lines ?? []).map((l) => ({ name: l.item_name, qtyText: `${dimText(l)}${fa(l.quantity, 4)} ${l.unit_name}`, price: n(l.unit_price), amount: n(l.net_amount), discount: n(l.discount_amount) })),
    totals: [
      { k: 'جمع کالا و خدمات', v: fa(inv.gross_total) }, { k: 'تخفیف', v: fa(inv.line_discount_total) }, { k: 'مالیات بر ارزش افزوده', v: fa(inv.vat_total) },
      { k: 'اضافات', v: fa(inv.additions_total) }, { k: 'سایر کسورات', v: fa(inv.deductions_total) }, { k: 'جمع فاکتور', v: fa(final), strong: true },
      ...(prev === null ? [] : [{ k: 'مانده حساب قبلی', v: balanceText(prev) }, { k: 'قابل پرداخت', v: balanceText(prev + effect), strong: true }]),
    ],
    finalAmount: final, description: inv.description, thanks: kind === 'sale' ? 'سپاس از خرید شما' : undefined,
  };
}

/** برگشت از خرید/فروش (با ستون انبار و شماره/تاریخ فاکتور اصلی) */
export function returnPrintDoc(kind: ReturnKind, r: Return, party: Party | null): PrintDoc<ReturnLine> {
  const K = RETURN_KIND[kind];
  const final = n(r.final_amount);
  return {
    title: K.title, number: r.return_number, date: r.return_date,
    meta: [{ k: `${K.invoice} اصلی`, v: `${fa(r.original_invoice_number)} — ${formatDate(r.original_invoice_date)}` }],
    party: partyOf(kind === 'sale' ? 'خریدار' : 'فروشنده', r.party_name, r.party_code, party),
    columns: [
      { header: 'ردیف', width: 6, align: 'center', render: (l) => fa(l.line_no) },
      { header: 'کد', width: 10, align: 'center', render: (l) => <span dir="ltr">{l.item_code}</span> },
      { header: 'شرح کالا', width: 20, render: (l) => l.item_name },
      { header: 'انبار', width: 10, render: (l) => l.warehouse_name },
      { header: 'مقدار برگشتی', width: 8, align: 'center', render: (l) => fa(l.quantity, 3) },
      { header: 'واحد', width: 7, align: 'center', render: (l) => l.unit_name },
      { header: 'فی برگشت', width: 10, align: 'left', render: (l) => fa(l.unit_price) },
      { header: 'تخفیف', width: 8, align: 'left', render: (l) => (n(l.discount_amount) ? fa(l.discount_amount) : '—') },
      { header: 'مبلغ', width: 11, align: 'left', carry: true, render: (l) => fa(l.net_amount) },
      { header: 'توضیحات', width: 10, render: (l) => l.description },
    ],
    rows: r.lines ?? [],
    rowText: (l) => `${l.item_name} ${l.description}`,
    rowAmount: (l) => n(l.net_amount),
    receiptLines: (r.lines ?? []).map((l) => ({ name: l.item_name, qtyText: `${fa(l.quantity, 3)} ${l.unit_name}`, price: n(l.unit_price), amount: n(l.net_amount), discount: n(l.discount_amount) })),
    totals: [
      { k: 'جمع اقلام برگشتی', v: fa(r.gross_total) }, { k: 'تخفیف', v: fa(r.line_discount_total) }, { k: 'اضافات', v: fa(r.additions_total) },
      { k: 'سایر کسورات', v: fa(r.deductions_total) }, { k: 'مالیات بر ارزش افزوده', v: fa(r.vat_total) }, { k: 'مبلغ نهایی برگشت', v: fa(final), strong: true },
    ],
    finalAmount: final, description: r.description,
  };
}
