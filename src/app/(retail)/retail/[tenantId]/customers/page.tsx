import Link from 'next/link';
import { Alert } from '@/components/ui';
import { listPartiesAction } from '@/features/store/parties/actions';
import { PARTY_TYPE_LABEL } from '@/features/store/parties/types';
import { canRunRetailOperation, retailBase } from '@/features/retail/access';
import { retailListQuery } from '@/features/retail/catalog';
import { requireRetailArea } from '@/features/retail/server';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';
import { RetailPagination, RetailSearch, retailLink, retailTable } from '@/features/retail/ListControls';

export default async function Page({ params, searchParams }: { params: Promise<{ tenantId: string }>; searchParams: Promise<{ q?: string; page?: string; created?: string }> }) {
  const { tenantId } = await params; const { access } = await requireRetailArea(tenantId, 'customers');
  const query = await searchParams; const { q, page } = retailListQuery(query); const base = `${retailBase(tenantId)}/customers`;
  const result = await listPartiesAction(tenantId, { q, page, perPage: 25 });
  if (result.status === 'error') return <Alert variant="danger">{result.message}</Alert>;
  return <><RetailPageHeader title="مشتریان و فروشندگان" description="اطلاعات مشتری و فروشنده را یک‌بار ثبت کنید؛ در صندوق، فاکتور و دریافت‌وپرداخت قابل استفاده است." />
    {query.created && <div className="mb-5"><Alert variant="success">طرف حساب و حساب مرتبط با او آماده استفاده هستند.</Alert></div>}
    {canRunRetailOperation(access, 'createCustomer') && <div className="mb-5 flex flex-wrap gap-3"><Link href={`${base}/new`} className={retailLink}>تعریف سریع مشتری</Link><Link href={`${base}/new-details`} className="rounded-lg border border-[var(--border-primary)] px-4 py-2 text-sm">تعریف کامل مشتری یا فروشنده</Link></div>}
    {canRunRetailOperation(access, 'createCustomer') && <Link href={`${base}/import`} className="ms-4 underline">ورود طرف حساب‌ها از اکسل</Link>}
    <RetailSearch q={q} />
    {!result.data.items.length ? <Alert variant="info">طرف حسابی پیدا نشد.</Alert> : <div className="overflow-x-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)]"><table className={retailTable}>
      <thead><tr>{['کد', 'نام', 'نوع همکاری', 'موبایل', 'وضعیت', ''].map((t, i) => <th key={i}>{t}</th>)}</tr></thead>
      <tbody>{result.data.items.map((p) => <tr key={p.id}><td>{p.code}</td><td>{p.name}</td><td>{PARTY_TYPE_LABEL[p.party_type]}</td><td dir="ltr">{p.mobile || '—'}</td><td>{p.is_active ? 'فعال' : 'غیرفعال'}</td><td><Link href={`${base}/${p.id}`} className="whitespace-nowrap underline">اطلاعات و ویرایش</Link></td></tr>)}</tbody>
    </table></div>}
    <RetailPagination base={base} page={page} total={result.data.total} query={{ q }} />
  </>;
}
