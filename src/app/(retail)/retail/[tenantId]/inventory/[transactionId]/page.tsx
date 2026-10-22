import Link from 'next/link';
import { Alert } from '@/components/ui';
import { getTransactionAction } from '@/features/inventory/transactions/actions';
import { STATUS_LABEL } from '@/features/inventory/transactions/types';
import { requireRetailArea } from '@/features/retail/server';
import { canRunRetailOperation, retailBase } from '@/features/retail/access';
import { RetailPageHeader } from '@/features/retail/RetailPageHeader';
import { FinalizeOpeningButton } from '@/features/retail/CatalogForms';
import { quantity, retailTable } from '@/features/retail/ListControls';

export default async function Page({ params }: { params: Promise<{ tenantId: string; transactionId: string }> }) {
  const { tenantId, transactionId } = await params; const { access } = await requireRetailArea(tenantId, 'inventory');
  const result = await getTransactionAction(tenantId, transactionId);
  if (result.status === 'error') return <Alert variant="danger">{result.message}</Alert>;
  const tx = result.data;
  if (tx.type_code !== 'INV_R_OPENING' || tx.direction !== 'receipt') return <Alert variant="info">این برگه رسید موجودی اولیه نیست؛ آن را در محیط کامل بررسی کنید.</Alert>;
  return <><RetailPageHeader title={`رسید موجودی اولیه ${quantity(tx.transaction_number)}`} description={`${tx.warehouse_name} — ${new Date(tx.document_date).toLocaleDateString('fa-IR')} — ${STATUS_LABEL[tx.status]}`} />
    {tx.status === 'finalized' && <div className="mb-5"><Alert variant="success">رسید قطعی شده است. موجودی از طریق همین رسید ثبت شده؛ رسید تکراری نسازید.</Alert></div>}
    {tx.description && <p className="mb-4 text-sm">{tx.description}</p>}
    <div className="mb-5 overflow-x-auto rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)]"><table className={retailTable}><thead><tr><th>کالا</th><th>واحد</th><th>مقدار</th>{tx.total_cost !== undefined && <><th>بهای واحد (ریال)</th><th>مبلغ (ریال)</th></>}</tr></thead>
      <tbody>{tx.lines?.map((line) => <tr key={line.id}><td>{line.product_name}</td><td>{line.unit_name}</td><td>{quantity(line.quantity)}</td>{tx.total_cost !== undefined && <><td>{line.unit_cost === undefined ? '—' : quantity(line.unit_cost)}</td><td>{line.total_cost === undefined ? '—' : quantity(line.total_cost)}</td></>}</tr>)}</tbody></table></div>
    {tx.status === 'draft' && (canRunRetailOperation(access, 'finalizeOpening') ? <FinalizeOpeningButton tenantId={tenantId} transactionId={tx.id} /> : <Alert variant="info">رسید پیش‌نویس است. برای تأیید و ثبت موجودی، کاربر دارای مجوز قطعی‌سازی باید آن را بررسی کند.</Alert>)}
    <div className="mt-5 flex flex-wrap gap-5 text-sm underline"><Link href={`${retailBase(tenantId)}/inventory`}>فهرست رسیدها</Link><Link href={`/tenants/${tenantId}/inventory/documents/${tx.id}`}>ویرایش و چاپ در محیط کامل</Link>
      {tx.voucher_id && (access.isOwner || access.permissions.has('*') || access.permissions.has('acc:journal:read')) && <Link href={`/tenants/${tenantId}/accounting/journal/${tx.voucher_id}`}>سند حسابداری در محیط کامل</Link>}
    </div>
  </>;
}
