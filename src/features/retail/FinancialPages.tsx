import Link from 'next/link';
import { Alert } from '@/components/ui';
import { getRetailFiscalYearAction } from './fiscal-year';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';
import { getInvoiceAction, listInvoicesAction } from '@/features/store/invoices/actions';
import { getPartyAction } from '@/features/store/parties/actions';
import { getVoucherAction, listAccountsAction, listVouchersAction } from '@/features/treasury/core/actions';
import { cashMovementShiftsAction } from '@/features/pos/actions';
import { METHOD_LABEL, type VoucherKind } from '@/features/treasury/core/types';
import { canRunRetailOperation, canUseRetailArea, retailBase } from './access';
import { retailListQuery } from './catalog';
import { quantity, RetailPagination, RetailSearch, retailLink, retailTable } from './ListControls';
import { RetailPageHeader } from './RetailPageHeader';
import { requireRetailArea, requireRetailOperation } from './server';
import { PurchaseForm, PurchaseRecoveryOnly, VoucherForm, VoucherRecoveryOnly } from './FinancialForms';

type TenantParams = { params: Promise<{ tenantId: string }> };
type ListParams = TenantParams & { searchParams: Promise<{ q?: string; page?: string }> };
const date = (value: string) => new Date(value).toLocaleDateString('fa-IR');
const voucherArea = (kind: VoucherKind) => kind === 'receipt' ? 'receipts' : 'payments';

export async function PurchaseListPage({ params, searchParams }: ListParams) {
  const { tenantId } = await params; const { access } = await requireRetailArea(tenantId, 'purchases');
  const { q, page } = retailListQuery(await searchParams); const base = `${retailBase(tenantId)}/purchases`;
  const result = await listInvoicesAction('purchase', tenantId, { page, pageSize: 25, sort: 'invoice_number', dir: 'desc', filters: {}, extra: { q } });
  if ('error' in result) return <Alert variant="danger">{result.error}</Alert>;
  return <><RetailPageHeader title="خرید کالا" description="فاکتورهای خرید، رسیدهای انبار و سندهای مالی مشترک شرکت را از اینجا بررسی کنید." />
    {canRunRetailOperation(access, 'createPurchase') && <Link href={`${base}/new`} className={`${retailLink} mb-5`}>خرید جدید</Link>}
    <RetailSearch q={q} label="شماره فاکتور، شماره فروشنده یا نام طرف حساب" />
    {!result.items.length ? <Alert variant="info">فاکتور خریدی پیدا نشد.</Alert> : <div className="overflow-x-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)]"><table className={retailTable}>
      <thead><tr>{['شماره', 'تاریخ', 'فروشنده', 'شماره فاکتور فروشنده', 'مبلغ نهایی (ریال)', 'مانده (ریال)', 'وضعیت', ''].map((label, i) => <th key={i}>{label}</th>)}</tr></thead>
      <tbody>{result.items.map((invoice) => <tr key={invoice.id}><td>{quantity(invoice.invoice_number)}</td><td>{date(invoice.invoice_date)}</td><td>{invoice.party_name}</td><td>{invoice.supplier_invoice_number || '—'}</td><td>{quantity(invoice.final_amount)}</td><td>{quantity(invoice.outstanding_amount)}</td><td>{invoice.payment_status === 'returned' ? 'برگشت کامل' : invoice.payment_status === 'paid' ? 'تسویه‌شده' : invoice.payment_status === 'partial' ? 'جزئی' : 'تسویه‌نشده'}</td><td><Link className="underline" href={`${base}/${invoice.id}`}>بررسی خرید</Link></td></tr>)}</tbody>
    </table></div>}
    <RetailPagination base={base} page={page} total={result.total} query={{ q }} />
  </>;
}

export async function PurchaseNewPage({ params }: TenantParams) {
  const { tenantId } = await params; const { user } = await requireRetailOperation(tenantId, 'createPurchase');
  const [fy, warehouses] = await Promise.all([getRetailFiscalYearAction(tenantId), listWarehousesAction(tenantId)]);
  const recovery = (message: string) => <PurchaseRecoveryOnly tenantId={tenantId} userId={user.id} message={message} />;
  if (fy.status === 'error') return recovery(fy.message);
  if (warehouses.status === 'error') return recovery(warehouses.message);
  if (!fy.data || fy.data.status !== 'open') return recovery('برای ثبت خرید جدید، ابتدا یک سال مالی باز در محیط کامل فعال کنید.');
  const active = warehouses.data.filter((w) => w.is_active);
  if (!active.length) return recovery('برای ثبت خرید جدید، ابتدا انبار فعال را در محیط کامل تعریف کنید.');
  return <><RetailPageHeader title="خرید جدید" description="فروشنده، انبار، کالاها و بهای خرید را وارد کنید. ثبت فاکتور، رسید انبار و سند مالی را هم‌زمان انجام می‌دهد." />
    <PurchaseForm key={`${tenantId}:${user.id}`} tenantId={tenantId} userId={user.id} fiscalYear={fy.data} warehouses={active} />
  </>;
}

export async function PurchaseDetailPage({ params }: { params: Promise<{ tenantId: string; invoiceId: string }> }) {
  const { tenantId, invoiceId } = await params; const { access } = await requireRetailArea(tenantId, 'purchases');
  const result = await getInvoiceAction('purchase', tenantId, invoiceId);
  if (result.status === 'error') return <Alert variant="danger">{result.message}</Alert>;
  const invoice = result.data; const base = retailBase(tenantId);
  return <><RetailPageHeader title={`خرید شماره ${quantity(invoice.invoice_number)}`} description={`${date(invoice.invoice_date)} — ${invoice.party_name}`} />
    <div className="mb-5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-5"><p className="text-lg font-bold">مبلغ نهایی: {quantity(invoice.final_amount)} ریال</p>
      <p className="mt-2 text-sm">مالیات: {quantity(invoice.vat_total)} — تخفیف ردیف‌ها: {quantity(invoice.line_discount_total)} ریال</p>
      <p className="mt-2 text-sm font-bold">{invoice.payment_status === 'returned' ? 'بسته‌شده با برگشت کامل' : invoice.payment_status === 'paid' ? 'تسویه‌شده' : invoice.payment_status === 'partial' ? 'تسویه جزئی' : 'تسویه‌نشده'} — پرداخت‌شده: {quantity(invoice.allocated_amount)} — مانده: {quantity(invoice.outstanding_amount)} ریال</p>
      {invoice.supplier_invoice_number && <p className="mt-2 text-sm">شماره فاکتور فروشنده: {invoice.supplier_invoice_number}</p>}{invoice.description && <p className="mt-2 text-sm">{invoice.description}</p>}
    </div>
    <div className="mb-5 overflow-x-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)]"><table className={retailTable}><thead><tr>{['کالا یا خدمت', 'انبار', 'مقدار', 'واحد', 'بهای واحد (ریال)', 'مالیات (ریال)', 'خالص ردیف (ریال)'].map((label) => <th key={label}>{label}</th>)}</tr></thead>
      <tbody>{invoice.lines?.map((line) => <tr key={line.line_no}><td>{line.item_name}</td><td>{line.warehouse_name || '—'}</td><td>{quantity(line.quantity)}</td><td>{line.unit_name}</td><td>{quantity(line.unit_price)}</td><td>{quantity(line.vat_amount)}</td><td>{quantity(line.net_amount)}</td></tr>)}</tbody></table></div>
    {invoice.receipts?.length ? <div className="mb-5 space-y-2"><h2 className="font-bold">رسیدهای انبار همین خرید</h2>{invoice.receipts.map((receipt) => <p key={receipt.transaction_id} className="text-sm">رسید {quantity(receipt.number)} — {receipt.warehouse_name}
      {canUseRetailArea(access, 'inventory') && <Link className="ms-3 underline" href={`/tenants/${tenantId}/inventory/documents/${receipt.transaction_id}`}>بررسی در محیط کامل</Link>}</p>)}</div> : null}
    <div className="flex flex-wrap items-center gap-4">
      {canRunRetailOperation(access, 'createPayment') && Number(invoice.outstanding_amount) > 0 && <Link className={retailLink} href={`${base}/payments/new?purchase=${invoice.id}`}>پرداخت مانده به فروشنده</Link>}
      {invoice.voucher && access.modules.some((m) => m.code === 'ACC' && m.enabled) && (access.isOwner || access.permissions.has('*') || access.permissions.has('acc:journal:read')) && <Link className="text-sm underline" href={`/tenants/${tenantId}/accounting/journal/${invoice.voucher.id}`}>سند حسابداری خرید در محیط کامل</Link>}
      <Link className="text-sm underline" href={`${base}/invoices/purchase/${invoice.id}`}>چاپ، جزئیات و اصلاح خرید</Link>
      <Link className="text-sm underline" href={`${base}/purchases`}>فهرست خریدها</Link>
    </div>
  </>;
}

export async function VoucherListPage({ params, searchParams, kind }: ListParams & { kind: VoucherKind }) {
  const { tenantId } = await params; const { access } = await requireRetailArea(tenantId, voucherArea(kind));
  const { q, page } = retailListQuery(await searchParams); const base = `${retailBase(tenantId)}/${voucherArea(kind)}`;
  const result = await listVouchersAction(kind, tenantId, { page, pageSize: 25, sort: 'voucher_number', dir: 'desc', filters: {}, extra: { q } });
  if ('error' in result) return <Alert variant="danger">{result.error}</Alert>;
  return <><RetailPageHeader title={kind === 'receipt' ? 'دریافت پول' : 'پرداخت پول'} description="قبض‌های خزانه‌داری شرکت و سندهای مالی آن‌ها از همین اطلاعات مشترک استفاده می‌کنند." />
    {canRunRetailOperation(access, kind === 'receipt' ? 'createReceipt' : 'createPayment') && <Link className={`${retailLink} mb-5`} href={`${base}/new`}>{kind === 'receipt' ? 'دریافت جدید' : 'پرداخت جدید'}</Link>}
    <RetailSearch q={q} label="شماره قبض، نام طرف حساب یا شرح" />
    {!result.items.length ? <Alert variant="info">قبضی پیدا نشد.</Alert> : <div className="overflow-x-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)]"><table className={retailTable}>
      <thead><tr>{['شماره', 'تاریخ', 'طرف حساب', 'مبلغ (ریال)', 'وضعیت', ''].map((label, i) => <th key={i}>{label}</th>)}</tr></thead><tbody>{result.items.map((voucher) => <tr key={voucher.id}><td>{quantity(voucher.voucher_number)}</td><td>{date(voucher.voucher_date)}</td><td>{voucher.party_name}</td><td>{quantity(voucher.total_amount)}</td><td>{voucher.status === 'posted' ? 'ثبت‌شده' : 'باطل‌شده'}</td><td><Link className="underline" href={`${base}/${voucher.id}`}>بررسی قبض</Link></td></tr>)}</tbody>
    </table></div>}
    <RetailPagination base={base} page={page} total={result.total} query={{ q }} />
  </>;
}

export async function VoucherNewPage({ params, searchParams, kind }: TenantParams & { searchParams: Promise<{ purchase?: string; sale?: string; party?: string; note?: string; amount?: string }>; kind: VoucherKind }) {
  const { tenantId } = await params; const { user, access } = await requireRetailOperation(tenantId, kind === 'receipt' ? 'createReceipt' : 'createPayment');
  const recovery = (message: string) => <VoucherRecoveryOnly tenantId={tenantId} userId={user.id} kind={kind} message={message} />;
  const accounts = await listAccountsAction(tenantId, undefined, true);
  if (accounts.status === 'error') return recovery(accounts.message);
  const active = accounts.data.filter((account) => account.is_active && ['cash', 'bank'].includes(account.kind));
  if (!active.length) return recovery('برای ثبت قبض جدید، ابتدا حساب نقدی یا بانکی را در بخش حساب‌های دریافت تعریف کنید.');
  const query = await searchParams;
  const purchaseId = query.purchase;
	const saleId = query.sale;
  const shifts = canUseRetailArea(access, 'sales') ? await cashMovementShiftsAction(tenantId) : null;
  let initialParty: { id: string; name: string } | undefined; let note = '';
  let allocation: { invoiceId: string; invoiceNumber: number; outstanding: string } | undefined;
  if (kind === 'payment' && purchaseId) {
    await requireRetailArea(tenantId, 'purchases');
    const purchase = await getInvoiceAction('purchase', tenantId, purchaseId);
    if (purchase.status === 'error') return recovery(purchase.message);
    initialParty = { id: purchase.data.party_id, name: purchase.data.party_name };
    allocation = { invoiceId: purchase.data.id, invoiceNumber: purchase.data.invoice_number, outstanding: purchase.data.outstanding_amount };
    note = `پرداخت به فروشنده بابت خرید شماره ${quantity(purchase.data.invoice_number)}`;
  } else if (kind === 'receipt' && saleId) {
    await requireRetailArea(tenantId, 'sales');
    const sale = await getInvoiceAction('sale', tenantId, saleId);
    if (sale.status === 'error') return recovery(sale.message);
    initialParty = { id: sale.data.party_id, name: sale.data.party_name };
    allocation = { invoiceId: sale.data.id, invoiceNumber: sale.data.invoice_number, outstanding: sale.data.outstanding_amount };
    note = `دریافت از مشتری بابت فروش شماره ${quantity(sale.data.invoice_number)}`;
  } else if (query.party) {
    const party = await getPartyAction(tenantId, query.party);
    if (party.status === 'success') initialParty = { id: party.data.id, name: party.data.name };
    note = (query.note ?? '').slice(0, 1000);
  }
  const requestedAmount = query.amount ?? allocation?.outstanding ?? '';
  const initialAmount = /^\d{1,14}(\.\d{1,2})?$/.test(requestedAmount) ? requestedAmount : '';
  return <><RetailPageHeader title={kind === 'receipt' ? 'دریافت جدید' : 'پرداخت جدید'} description="وجه نقد یا بانکی را با مبلغ واقعی و تاریخ جابه‌جایی ثبت کنید." />
    {shifts?.status === 'error' && <div className="mb-5"><Alert variant="warning">دریافت شیفت‌های قابل اتصال ممکن نشد. ارتباط با شیفت فعلاً در دسترس نیست؛ قبض مستقل همچنان قابل ثبت است.</Alert></div>}
    <VoucherForm key={`${tenantId}:${user.id}:${kind}:${purchaseId ?? saleId ?? query.party ?? ''}`} tenantId={tenantId} userId={user.id} kind={kind} accounts={active} initialParty={initialParty} initialNote={note} initialAmount={initialAmount} allocation={allocation} cashShifts={shifts?.status === 'success' ? shifts.data : []} />
  </>;
}

export async function VoucherDetailPage({ params, kind }: { params: Promise<{ tenantId: string; voucherId: string }>; kind: VoucherKind }) {
  const { tenantId, voucherId } = await params; const { access } = await requireRetailArea(tenantId, voucherArea(kind));
  const result = await getVoucherAction(kind, tenantId, voucherId);
  if (result.status === 'error') return <Alert variant="danger">{result.message}</Alert>;
  const voucher = result.data;
  return <><RetailPageHeader title={`${kind === 'receipt' ? 'دریافت' : 'پرداخت'} شماره ${quantity(voucher.voucher_number)}`} description={`${date(voucher.voucher_date)} — ${voucher.party_name} — ${voucher.status === 'posted' ? 'ثبت‌شده' : 'باطل‌شده'}`} />
    <div className="mb-5 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-5"><p className="text-lg font-bold">مبلغ قبض: {quantity(voucher.total_amount)} ریال</p>{voucher.description && <p className="mt-3 text-sm">{voucher.description}</p>}{voucher.status === 'cancelled' && <p className="mt-3 text-sm">دلیل ابطال: {voucher.cancel_reason}</p>}</div>
    {voucher.register_shift_id && <div className="mb-5"><Alert variant="info">این قبض به شیفت صندوق «{voucher.register_name}» مرتبط است. بخش نقدی: {quantity(voucher.shift_cash_amount ?? '0')} ریال.
      {canUseRetailArea(access, 'shifts') && <Link className="ms-3 underline" href={`${retailBase(tenantId)}/shifts`}>گزارش شیفت‌ها</Link>}</Alert></div>}
    {!!voucher.allocations?.length && <div className="mb-5"><Alert variant="success">{voucher.status === 'cancelled' ? 'تخصیص آزادشده پس از ابطال:' : 'تخصیص به فاکتور:'} {voucher.allocations.map((item) => <Link key={item.invoice_id} className="ms-2 underline" href={`${retailBase(tenantId)}/${item.invoice_kind === 'sale' ? 'invoices/sale' : 'purchases'}/${item.invoice_id}`}>شماره {quantity(item.invoice_number)} به مبلغ {quantity(item.amount)} ریال</Link>)}</Alert></div>}
    <div className="mb-5 overflow-x-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)]"><table className={retailTable}><thead><tr><th>روش</th><th>حساب</th><th>مبلغ (ریال)</th><th>شماره پیگیری</th></tr></thead><tbody>{voucher.lines?.map((line) => <tr key={line.line_no}><td>{METHOD_LABEL[line.method]}</td><td>{line.account_title || line.cheque_number || '—'}</td><td>{quantity(line.amount)}</td><td>{line.reference || '—'}</td></tr>)}</tbody></table></div>
    <div className="flex flex-wrap gap-4 text-sm underline">
      <Link href={`${retailBase(tenantId)}/${voucherArea(kind)}`}>فهرست قبض‌ها</Link>
      <Link href={`/tenants/${tenantId}/treasury/vouchers/${kind}/${voucher.id}`}>چاپ و جزئیات در محیط کامل</Link>
      {voucher.journal_voucher_id && access.modules.some((m) => m.code === 'ACC' && m.enabled) && (access.isOwner || access.permissions.has('*') || access.permissions.has('acc:journal:read')) && <Link href={`/tenants/${tenantId}/accounting/journal/${voucher.journal_voucher_id}`}>سند حسابداری قبض در محیط کامل</Link>}
    </div>
  </>;
}
