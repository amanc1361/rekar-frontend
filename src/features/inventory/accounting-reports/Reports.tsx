'use client';

import Link from 'next/link';
import { Fragment, useEffect, useState, useTransition } from 'react';
import { FileSpreadsheet, Printer } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { formatDate } from '@/lib/utils/format';
import { todayIsoDate } from '@/lib/utils/jalali';
import { excelAction, fifoIssueAction, fifoLayersAction, kardexAction, stockCardAction } from './actions';
import type { CardRow, CardTotals, Filters, KardexOpening, KardexRow, KardexTotals, Layer, Method, Option, Piece } from './types';
import { amount, blank, downloadXlsx, fi, FilterBar, filterSummary, Modal, PrintHeader, qty } from './ui';
import { KardexPrint, StockCardPrint } from './print';

const PAGE = 50;
const th = 'border border-[var(--border-primary)] px-2 py-1.5 font-medium';
const td = 'border border-[var(--border-primary)] px-2 py-1.5';
const num = `${td} text-end tabular-nums whitespace-nowrap`;

function monthStart() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
}
const emptyFilters = (): Filters => ({ from: monthStart(), to: todayIsoDate(), warehouse_id: '', variant_id: '', category_id: '', type_id: '', q: '', product_type: '', tracking_type: '' });

type Common = { tenantId: string; method: Method; title: string; company: string; warehouses: Option[]; categories: Option[]; types: (Option & { group: string })[] };

function Pager({ page, total, onPage, pending }: { page: number; total: number; onPage: (p: number) => void; pending: boolean }) {
  const pages = Math.max(1, Math.ceil(total / PAGE));
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-center gap-3 text-sm print:hidden">
      <Button size="sm" variant="outline" disabled={page <= 1 || pending} onClick={() => onPage(page - 1)}>قبلی</Button>
      <span>صفحه‌ی {page.toLocaleString('fa-IR')} از {pages.toLocaleString('fa-IR')}</span>
      <Button size="sm" variant="outline" disabled={page >= pages || pending} onClick={() => onPage(page + 1)}>بعدی</Button>
    </div>
  );
}

/** نوار ابزار: Excel سرور (همه‌ی ردیف‌ها) و چاپ */
function Toolbar({ onExcel, onPrint, pending }: { onExcel: () => void; onPrint: () => void; pending: boolean }) {
  return (
    <div className="flex justify-end gap-2 print:hidden">
      <Button size="sm" variant="outline" iconStart={<FileSpreadsheet size={14} />} onClick={onExcel} disabled={pending}>Excel</Button>
      <Button size="sm" variant="outline" iconStart={<Printer size={14} />} onClick={onPrint} disabled={pending}>چاپ</Button>
    </div>
  );
}

// ═══ Drill-down FIFO ═══

function PiecesTable({ pieces }: { pieces: Piece[] }) {
  return (
    <table className="w-full border-collapse text-sm">
      <thead className="bg-[var(--bg-secondary)]"><tr>{['تاریخ لایه', 'رسید مبدأ', 'انبار', 'مقدار اصلی لایه', 'مقدار مصرف‌شده', 'مانده‌ی لایه پس از مصرف', 'فی لایه', 'مبلغ'].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
      <tbody>
        {pieces.map((p, i) => (
          <tr key={i} className={p.deficit ? 'text-[var(--danger)]' : ''}>
            <td className={td}>{formatDate(p.layer_date)}</td>
            <td className={td}>{p.deficit ? p.source_type : <>{p.source_type} {p.source_number.toLocaleString('fa-IR')}</>}</td>
            <td className={td}>{p.warehouse_name}</td>
            <td className={num}>{p.deficit ? '—' : qty(p.original_qty)}</td>
            <td className={num}>{qty(p.consumed_qty)}</td>
            <td className={num}>{p.deficit ? '—' : qty(p.remaining_after)}</td>
            <td className={num}>{fi(p.unit_cost)}</td>
            <td className={num}>{amount(p.amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function LayersTable({ data }: { data: { layers: Layer[]; deficit_qty: string; deficit_value: string } }) {
  const tot = data.layers.reduce((s, l) => ({ q: s.q + Number(l.remaining_qty), v: s.v + Number(l.remaining_value) }), { q: 0, v: 0 });
  return (
    <>
      <table className="w-full border-collapse text-sm">
        <thead className="bg-[var(--bg-secondary)]"><tr>{['انبار', 'تاریخ لایه', 'رسید مبدأ', 'مقدار اصلی', 'مصرف‌شده', 'مانده', 'فی لایه', 'مبلغ مانده'].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
        <tbody>
          {data.layers.length === 0 && <tr><td colSpan={8} className={`${td} text-center text-[var(--text-tertiary)]`}>لایه‌ای باقی نمانده است.</td></tr>}
          {data.layers.map((l, i) => (
            <tr key={i}>
              <td className={td}>{l.warehouse_name}</td><td className={td}>{formatDate(l.layer_date)}</td>
              <td className={td}>{l.source_type} {l.source_number.toLocaleString('fa-IR')}</td>
              <td className={num}>{qty(l.original_qty)}</td><td className={num}>{qty(l.consumed_qty)}</td><td className={num}>{qty(l.remaining_qty)}</td>
              <td className={num}>{fi(l.unit_cost)}</td><td className={num}>{amount(l.remaining_value)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr className="font-semibold"><td className={td} colSpan={5}>جمع لایه‌های باقی‌مانده</td><td className={num}>{qty(tot.q)}</td><td className={td} /><td className={num}>{amount(tot.v)}</td></tr></tfoot>
      </table>
      {!blank(data.deficit_qty) && (
        <p className="mt-2 text-[var(--danger)]">کسری موجودی (موجودی منفی): {qty(data.deficit_qty)} به مبلغ {amount(data.deficit_value)} — با ورود بعدی پوشش داده می‌شود.</p>
      )}
    </>
  );
}

// ═══ کارت حسابداری موجودی کالا ═══

export function StockCardReport(p: Common) {
  const [filters, setFilters] = useState(emptyFilters);
  const [variantLabel, setVariantLabel] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ rows: CardRow[]; totals: CardTotals; method_title: string; total: number } | null>(null);
  const [layers, setLayers] = useState<{ row: CardRow; data: { layers: Layer[]; deficit_qty: string; deficit_value: string } } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fifo = p.method === 'fifo';
  const fiLabel = fifo ? 'فی متوسط' : 'فی';
  const load = (f: Filters, pg: number) => start(async () => {
    setError(null);
    const r = await stockCardAction(p.tenantId, p.method, f, pg, PAGE);
    if (r.status === 'error') return setError(r.message);
    setData(r.data);
    setFilters(f);
    setPage(pg);
  });
  const excel = () => start(async () => {
    const r = await excelAction(p.tenantId, 'stock-card', p.method, filters);
    if (r.status === 'error') return setError(r.message);
    downloadXlsx(r.data.data, r.data.filename);
  });
  const openLayers = (row: CardRow) => start(async () => {
    const r = await fifoLayersAction(p.tenantId, row.variant_id, filters.to, filters.warehouse_id);
    if (r.status === 'error') return setError(r.message);
    setLayers({ row, data: r.data });
  });
  const summary = filterSummary(filters, { ...p, variantLabel });
  // چاپ: همه‌ی ردیف‌های فیلترشده (صفحه‌های ۲۰۰تایی) روی قالب واحد
  const [printRows, setPrintRows] = useState<CardRow[] | null>(null);
  const printAll = () => start(async () => {
    if (!data) return;
    const all: CardRow[] = [];
    for (let pg = 1; pg <= Math.max(1, Math.ceil(data.total / 200)); pg++) {
      const r = await stockCardAction(p.tenantId, p.method, filters, pg, 200);
      if (r.status === 'error') return setError(r.message);
      all.push(...r.data.rows);
    }
    setPrintRows(all);
  });
  const group = (t: string) => <th colSpan={3} className={`${th} text-center`}>{t}</th>;
  return (
    <div className="space-y-3">
      <FilterBar tenantId={p.tenantId} value={filters} warehouses={p.warehouses} categories={p.categories} types={p.types} pending={pending}
        onApply={(f, l) => { setVariantLabel(l); load(f, 1); }} />
      {error && <Alert variant="danger">{error}</Alert>}
      {data && (
        <>
          <Toolbar onExcel={excel} onPrint={printAll} pending={pending} />
          <PrintHeader company={p.company} title={p.title} method={data.method_title} lines={summary} />
          <div className="text-xs text-[var(--text-secondary)] print:hidden">{summary.join(' — ')}{filters.type_id && ' — ورود و خروج فقط همان نوع عملیات؛ مانده‌ها کامل‌اند'}</div>
          {fifo && <p className="text-xs text-[var(--text-tertiary)] print:hidden">«فی متوسط» = مبلغ ÷ مقدار؛ مانده‌ی FIFO از چند لایه با فی متفاوت است — برای لایه‌های واقعی روی مبلغ پایان دوره کلیک کنید؛ لایه‌های مصرف‌شده‌ی هر خروج در کاردکس FIFO.</p>}
          <div className="max-h-[70vh] overflow-auto rounded-lg border border-[var(--border-primary)] print:max-h-none print:overflow-visible">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-[var(--bg-secondary)] print:static">
                <tr>
                  <th rowSpan={2} className={th}>کد کالا</th><th rowSpan={2} className={th}>نام کالا</th><th rowSpan={2} className={th}>گونه</th><th rowSpan={2} className={th}>واحد</th>
                  {group('اول دوره')}{group('ورود')}{group('خروج')}{group('پایان دوره')}
                </tr>
                <tr>
                  {['موجودی اول دوره', `${fiLabel} اول دوره`, 'مبلغ اول دوره', 'مقدار ورود', `${fiLabel} ورود`, 'مبلغ ورود', 'مقدار خروج', `${fiLabel} خروج`, 'مبلغ خروج',
                    'موجودی پایان دوره', `${fiLabel} پایان دوره`, 'مبلغ پایان دوره'].map((h) => <th key={h} className={th}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 && <tr><td colSpan={16} className={`${td} py-6 text-center text-[var(--text-tertiary)]`}>در بازه‌ی انتخاب‌شده موردی یافت نشد.</td></tr>}
                {data.rows.map((r) => (
                  <tr key={r.variant_id}>
                    <td className={td}>{r.code}</td><td className={td}>{r.name}</td><td className={td}>{r.variant_label}</td><td className={td}>{r.unit}</td>
                    <td className={num}>{qty(r.opening_qty)}</td><td className={num}>{blank(r.opening_qty) ? '' : fi(r.opening_unit_cost)}</td><td className={num}>{amount(r.opening_amount)}</td>
                    <td className={num}>{qty(r.in_qty)}</td><td className={num}>{blank(r.in_qty) ? '' : fi(r.in_unit_cost)}</td><td className={num}>{amount(r.in_amount)}</td>
                    <td className={num}>{qty(r.out_qty)}</td><td className={num}>{blank(r.out_qty) ? '' : fi(r.out_unit_cost)}</td>
                    <td className={num}>{fifo && !blank(r.out_qty)
                      ? <Link className="underline decoration-dotted" title="لایه‌های مصرف‌شده در کاردکس FIFO"
                          href={`/tenants/${p.tenantId}/inventory/accounting-reports/fifo-kardex?variant=${r.variant_id}&from=${filters.from}&to=${filters.to}`}>{amount(r.out_amount)}</Link>
                      : amount(r.out_amount)}</td>
                    <td className={num}>{qty(r.ending_qty)}</td><td className={num}>{blank(r.ending_qty) ? '' : fi(r.ending_unit_cost)}</td>
                    <td className={num}>{fifo
                      ? <button type="button" className="underline decoration-dotted" onClick={() => openLayers(r)} title="لایه‌های FIFO باقی‌مانده">{amount(r.ending_amount)}</button>
                      : amount(r.ending_amount)}</td>
                  </tr>
                ))}
              </tbody>
              {/* جمع: فقط مبلغ؛ فی هرگز جمع زده نمی‌شود و مقدار کالاهای مختلف قابل جمع نیست */}
              <tfoot className="sticky bottom-0 bg-[var(--bg-secondary)] font-semibold print:static">
                <tr>
                  <td className={td} colSpan={4}>جمع ({data.totals.count.toLocaleString('fa-IR')} کالا)</td>
                  <td className={td} colSpan={2} /><td className={num}>{amount(data.totals.opening_amount)}</td>
                  <td className={td} colSpan={2} /><td className={num}>{amount(data.totals.in_amount)}</td>
                  <td className={td} colSpan={2} /><td className={num}>{amount(data.totals.out_amount)}</td>
                  <td className={td} colSpan={2} /><td className={num}>{amount(data.totals.ending_amount)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <Pager page={page} total={data.total} pending={pending} onPage={(pg) => load(filters, pg)} />
        </>
      )}
      {layers && (
        <Modal title={`لایه‌های FIFO باقی‌مانده — ${layers.row.code} ${layers.row.name} — پایان ${formatDate(filters.to)}`} onClose={() => setLayers(null)}>
          <LayersTable data={layers.data} />
        </Modal>
      )}
      {printRows && data && <StockCardPrint title={p.title} fifo={p.method === 'fifo'} rows={printRows} onDone={() => setPrintRows(null)}
        meta={[`روش ارزش‌گذاری: ${data.method_title}`, summary[0], summary.slice(1).join(' — ')]} />}
    </div>
  );
}

// ═══ گردش مقدار و کاردکس ═══

export function KardexReport(p: Common & { initial?: Partial<Filters> }) {
  const [filters, setFilters] = useState<Filters>(() => ({ ...emptyFilters(), ...p.initial }));
  const [variantLabel, setVariantLabel] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ rows: KardexRow[]; openings: KardexOpening[]; totals: KardexTotals; method_title: string; total: number } | null>(null);
  const [pieces, setPieces] = useState<{ row: KardexRow; pieces: Piece[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fifo = p.method === 'fifo';
  const load = (f: Filters, pg: number) => start(async () => {
    setError(null);
    const r = await kardexAction(p.tenantId, p.method, f, pg, PAGE);
    if (r.status === 'error') return setError(r.message);
    setData(r.data);
    setFilters(f);
    setPage(pg);
  });
  const excel = () => start(async () => {
    const r = await excelAction(p.tenantId, 'kardex', p.method, filters);
    if (r.status === 'error') return setError(r.message);
    downloadXlsx(r.data.data, r.data.filename);
  });
  const openIssue = (row: KardexRow) => start(async () => {
    const r = await fifoIssueAction(p.tenantId, row.movement_id);
    if (r.status === 'error') return setError(r.message);
    setPieces({ row, pieces: r.data });
  });
  // از پیوند «مبلغ خروج» کارت FIFO: کاردکس همان کالا خودکار نمایش داده می‌شود
  useEffect(() => { if (p.initial?.variant_id) load(filters, 1); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const summary = filterSummary(filters, { ...p, variantLabel });
  // چاپ: همه‌ی ردیف‌های فیلترشده (صفحه‌های ۲۰۰تایی) روی قالب واحد
  const [printRows, setPrintRows] = useState<KardexRow[] | null>(null);
  const printAll = () => start(async () => {
    if (!data) return;
    const all: KardexRow[] = [];
    for (let pg = 1; pg <= Math.max(1, Math.ceil(data.total / 200)); pg++) {
      const r = await kardexAction(p.tenantId, p.method, filters, pg, 200);
      if (r.status === 'error') return setError(r.message);
      all.push(...r.data.rows);
    }
    setPrintRows(all);
  });
  const openings = new Map((data?.openings ?? []).map((o) => [o.variant_id, o]));
  const group = (t: string) => <th colSpan={3} className={`${th} text-center`}>{t}</th>;
  return (
    <div className="space-y-3">
      <FilterBar tenantId={p.tenantId} value={filters} warehouses={p.warehouses} categories={p.categories} types={p.types} pending={pending}
        onApply={(f, l) => { setVariantLabel(l); load(f, 1); }} />
      {error && <Alert variant="danger">{error}</Alert>}
      {data && (
        <>
          <Toolbar onExcel={excel} onPrint={printAll} pending={pending} />
          <PrintHeader company={p.company} title={p.title} method={data.method_title} lines={summary} />
          <div className="text-xs text-[var(--text-secondary)] print:hidden">{summary.join(' — ')}</div>
          <div className="max-h-[70vh] overflow-auto rounded-lg border border-[var(--border-primary)] print:max-h-none print:overflow-visible">
            <table className="w-full border-collapse text-sm">
              <thead className="sticky top-0 z-10 bg-[var(--bg-secondary)] print:static">
                <tr>
                  {['تاریخ', 'شماره سند', 'نوع عملیات', 'انبار', 'کد کالا', 'نام کالا', 'گونه', 'واحد'].map((h) => <th key={h} rowSpan={2} className={th}>{h}</th>)}
                  {group('ورود')}{group('خروج')}{group('مانده')}
                </tr>
                <tr>
                  {['مقدار ورود', 'فی ورود', 'مبلغ ورود', 'مقدار خروج', fifo ? 'فی خروج (مؤثر)' : 'فی خروج', 'مبلغ خروج', 'مقدار مانده', fifo ? 'فی متوسط مانده' : 'فی مانده', 'مبلغ مانده']
                    .map((h) => <th key={h} className={th}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.rows.length === 0 && <tr><td colSpan={17} className={`${td} py-6 text-center text-[var(--text-tertiary)]`}>در بازه‌ی انتخاب‌شده موردی یافت نشد.</td></tr>}
                {data.rows.map((r, i) => {
                  const first = i === 0 || data.rows[i - 1].variant_id !== r.variant_id;
                  const o = first ? openings.get(r.variant_id) : undefined;
                  return (
                    <Fragment key={r.movement_id}>
                      {o && (i > 0 || page === 1) && (
                        <tr className="bg-[var(--bg-secondary)]/60 italic">
                          <td className={td}>{formatDate(filters.from)}</td><td className={td} colSpan={3}>مانده‌ی اول دوره</td>
                          <td className={td}>{r.code}</td><td className={td}>{r.name}</td><td className={td}>{r.variant_label}</td><td className={td}>{r.unit}</td>
                          <td className={td} colSpan={6} />
                          <td className={num}>{qty(o.qty)}</td><td className={num}>{blank(o.qty) ? '' : fi(o.unit_cost)}</td><td className={num}>{amount(o.amount)}</td>
                        </tr>
                      )}
                      <tr>
                        <td className={`${td} whitespace-nowrap`}>{formatDate(r.date)}</td>
                        <td className={td}><Link className="hover:underline" href={`/tenants/${p.tenantId}/inventory/documents/${r.transaction_id}`}>{r.transaction_number.toLocaleString('fa-IR')}</Link></td>
                        <td className={td}>{r.operation}</td><td className={td}>{r.warehouse_name}</td>
                        <td className={td}>{r.code}</td><td className={td}>{r.name}</td><td className={td}>{r.variant_label}</td><td className={td}>{r.unit}</td>
                        <td className={num}>{blank(r.in_qty) ? '' : qty(r.in_qty)}</td><td className={num}>{blank(r.in_qty) ? '' : fi(r.in_unit_cost)}</td>
                        <td className={num}>{blank(r.in_qty) ? '' : amount(r.in_amount)}</td>
                        <td className={num}>{blank(r.out_qty) ? '' : qty(r.out_qty)}</td><td className={num}>{blank(r.out_qty) ? '' : fi(r.out_unit_cost)}</td>
                        <td className={num}>{blank(r.out_qty) ? '' : fifo && r.fifo_layers > 0
                          ? <button type="button" className="underline decoration-dotted" onClick={() => openIssue(r)}
                              title={`مصرف از ${r.fifo_layers.toLocaleString('fa-IR')} لایه — نمایش لایه‌ها`}>{amount(r.out_amount)}</button>
                          : amount(r.out_amount)}</td>
                        <td className={num}>{qty(r.balance_qty)}</td><td className={num}>{blank(r.balance_qty) ? '' : fi(r.balance_unit_cost)}</td>
                        <td className={num}>{amount(r.balance_amount)}</td>
                      </tr>
                    </Fragment>
                  );
                })}
              </tbody>
              {/* جمع بازه: فقط مبلغ ورود و خروج؛ فی و مانده جمع زده نمی‌شوند */}
              <tfoot className="sticky bottom-0 bg-[var(--bg-secondary)] font-semibold print:static">
                <tr>
                  <td className={td} colSpan={8}>جمع بازه ({data.totals.rows.toLocaleString('fa-IR')} ردیف)</td>
                  <td className={td} colSpan={2} /><td className={num}>{amount(data.totals.in_amount)}</td>
                  <td className={td} colSpan={2} /><td className={num}>{amount(data.totals.out_amount)}</td>
                  <td className={td} colSpan={3} />
                </tr>
              </tfoot>
            </table>
          </div>
          <Pager page={page} total={data.total} pending={pending} onPage={(pg) => load(filters, pg)} />
        </>
      )}
      {pieces && (
        <Modal title={`لایه‌های FIFO مصرف‌شده — سند ${pieces.row.transaction_number.toLocaleString('fa-IR')} — ${pieces.row.code} ${pieces.row.name}`} onClose={() => setPieces(null)}>
          <PiecesTable pieces={pieces.pieces} />
          <p className="mt-2 text-xs text-[var(--text-tertiary)]">فی خروج در جدول اصلی = مبلغ کل ÷ مقدار (فی مؤثر)؛ لایه‌های بالا بهای واقعی هستند.</p>
        </Modal>
      )}
      {printRows && data && <KardexPrint title={p.title} fifo={p.method === 'fifo'} rows={printRows} onDone={() => setPrintRows(null)}
        meta={[`روش ارزش‌گذاری: ${data.method_title}`, summary[0], summary.slice(1).join(' — ')]} />}
    </div>
  );
}
