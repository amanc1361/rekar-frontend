import Link from 'next/link';
import { Alert } from '@/components/ui';
import { listTransactionsAction } from '@/features/inventory/transactions/actions';
import { STATUS_LABEL } from '@/features/inventory/transactions/types';
import { requireRetailArea } from '@/features/retail/server';
import { canUseRetailArea, retailBase } from '@/features/retail/access';
import { retailListQuery } from '@/features/retail/catalog';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';
import { quantity, RetailPagination, retailLink, retailTable } from '@/features/retail/ListControls';

export default async function Page({ params, searchParams }: { params: Promise<{ tenantId: string }>; searchParams: Promise<{ page?: string }> }) {
  const { tenantId } = await params; const { access } = await requireRetailArea(tenantId, 'inventory');
  const { page } = retailListQuery(await searchParams); const base = `${retailBase(tenantId)}/inventory`;
  const result = await listTransactionsAction(tenantId, { direction: 'receipt', page, per_page: 25 });
  if (result.status === 'error') return <Alert variant="danger">{result.message}</Alert>;
  return <><RetailPageHeader title="موجودی اولیه و رسیدهای انبار" description="پیش‌نویس، موجودی را تغییر نمی‌دهد. رسید موجودی اولیه را پس از بررسی قطعی کنید. برای خرید جدید از فاکتور خرید استفاده کنید." />
    {canUseRetailArea(access, 'products') && <Link href={`${retailBase(tenantId)}/products`} className={`${retailLink} mb-5`}>انتخاب کالا برای موجودی اولیه</Link>}
    {!result.data.items.length ? <Alert variant="info">هنوز رسیدی ثبت نشده است.</Alert> : <div className="overflow-x-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)]"><table className={retailTable}>
      <thead><tr>{['شماره', 'تاریخ', 'نوع رسید', 'انبار', 'وضعیت', ''].map((t, i) => <th key={i}>{t}</th>)}</tr></thead>
      <tbody>{result.data.items.map((tx) => <tr key={tx.id}><td>{quantity(tx.transaction_number)}</td><td>{new Date(tx.document_date).toLocaleDateString('fa-IR')}</td><td>{tx.type_title}</td><td>{tx.warehouse_name}</td><td>{STATUS_LABEL[tx.status]}</td><td><Link className="whitespace-nowrap underline" href={tx.type_code === 'INV_R_OPENING' ? `${base}/${tx.id}` : `/tenants/${tenantId}/inventory/documents/${tx.id}`}>{tx.type_code === 'INV_R_OPENING' ? 'بررسی رسید' : 'بررسی در محیط کامل'}</Link></td></tr>)}</tbody>
    </table></div>}
    <RetailPagination base={base} page={page} total={result.data.total} />
  </>;
}
