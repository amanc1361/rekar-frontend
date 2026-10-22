import Link from 'next/link';
import { Alert } from '@/components/ui';
import { listProductStockAction } from '@/features/inventory/actions/product_list';
import { listPriceListsAction } from '@/features/inventory/catalog/actions';
import { requireRetailArea } from '@/features/retail/server';
import { canRunRetailOperation, retailBase } from '@/features/retail/access';
import { retailListQuery } from '@/features/retail/catalog';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';
import { quantity, RetailPagination, RetailSearch, retailLink, retailTable } from '@/features/retail/ListControls';

export default async function Page({ params, searchParams }: { params: Promise<{ tenantId: string }>; searchParams: Promise<{ q?: string; by?: string; page?: string }> }) {
  const { tenantId } = await params; const { access } = await requireRetailArea(tenantId, 'products');
  const query = retailListQuery(await searchParams); const base = `${retailBase(tenantId)}/products`;
  const [result, lists] = await Promise.all([listProductStockAction(tenantId, {
    page: query.page, pageSize: 25, sort: 'code', dir: 'asc', filters: query.q ? { [query.by]: query.q } : {},
  }), listPriceListsAction(tenantId)]);
  if ('error' in result) return <Alert variant="danger">{result.error}</Alert>;
  if (lists.status === 'error') return <Alert variant="danger">{lists.message}</Alert>;
  const defaultList = lists.data.find((l) => l.is_default);
  return <><RetailPageHeader title="کالا، قیمت و موجودی" description="موجودی به تفکیک انبار و قیمت پایه از فهرست پیش‌فرض نمایش داده می‌شود؛ قیمت نهایی صندوق ممکن است بر اساس فهرست و واحد صندوق متفاوت باشد." />
    {canRunRetailOperation(access, 'createProduct') && <Link href={`${base}/new`} className={`${retailLink} mb-5`}>تعریف کالای ساده</Link>}
    <RetailSearch q={query.q} by={query.by} />
    {!result.items.length ? <Alert variant="info">کالایی پیدا نشد.</Alert> : <div className="overflow-x-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)]"><table className={retailTable}>
      <thead><tr>{['کد', 'نام کالا', 'بارکد', 'واحد', 'انبار', 'موجودی', `قیمت پایه (${defaultList?.currency_code === 'IRR' ? 'ریال' : defaultList?.currency_code ?? 'بدون فهرست'})`, 'وضعیت', ''].map((t, i) => <th key={i}>{t}</th>)}</tr></thead>
      <tbody>{result.items.map((row) => <tr key={`${row.variant_id}:${row.warehouse_id}`}><td>{row.code}</td><td>{row.name}</td><td dir="ltr">{row.barcode || '—'}</td><td>{row.unit}</td><td>{row.warehouse || 'بدون موجودی انبار'}</td><td>{quantity(row.stock)}</td><td>{defaultList ? quantity(row.sale_price) : '—'}</td><td>{row.is_active ? 'فعال' : 'غیرفعال'}</td><td><Link href={`${base}/${row.product_id}`} className="whitespace-nowrap underline">جزئیات و قیمت</Link></td></tr>)}</tbody>
    </table></div>}
    <RetailPagination base={base} page={query.page} total={result.total} query={{ q: query.q, by: query.by }} />
  </>;
}
