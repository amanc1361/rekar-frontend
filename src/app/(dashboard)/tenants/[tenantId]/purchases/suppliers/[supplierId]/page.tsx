import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  FileText, Wallet, Plus, Printer, TrendingDown, TrendingUp,
} from 'lucide-react';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import {
  getSupplierAction, getSupplierBalanceAction,
  listPurchaseDocsAction, listPurchasePaymentsAction,
} from '@/features/purchases/actions';
import { listAccountsAction } from '@/features/accounting/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate } from '@/lib/utils';
import { SupplierForm } from '../SupplierForm';
import { PurchaseStatusBadge } from '@/features/purchases/components/PurchaseStatusBadge';
import { getPurchaseDocTypeLabel, getPaymentMethodLabel } from '@/features/purchases/helpers';

type Props = {
  params: Promise<{ tenantId: string; supplierId: string }>;
};

export const metadata = { title: 'تامین‌کننده' };

export default async function SupplierDetailPage({ params }: Props) {
  const { tenantId, supplierId } = await params;
  const [supplierResult, balanceResult, accountsResult, docsResult, paysResult] = await Promise.all([
    getSupplierAction(tenantId, supplierId),
    getSupplierBalanceAction(tenantId, supplierId),
    listAccountsAction(tenantId),
    listPurchaseDocsAction(tenantId, { supplier_id: supplierId }),
    listPurchasePaymentsAction(tenantId, { supplier_id: supplierId }),
  ]);

  if (supplierResult.status === 'error') {
    if (supplierResult.message?.includes('not found')) notFound();
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{supplierResult.message}</Alert>
      </TenantModulePageContainer>
    );
  }
  if (accountsResult.status === 'error') {
    return (
      <TenantModulePageContainer>
        <Alert variant="danger">{accountsResult.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const supplier = supplierResult.data;
  const balance = balanceResult.status === 'success' ? balanceResult.data.balance : '0';
  const docs = docsResult.status === 'success' ? docsResult.data : [];
  const pays = paysResult.status === 'success' ? paysResult.data : [];

  const totalPurchased = docs
    .filter((d) => d.document_type === 'invoice' && d.status !== 'voided')
    .reduce((sum, d) => sum + Number(d.total_amount), 0);

  const totalPaid = pays.filter((p) => !p.is_voided).reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <TenantModulePageContainer>
      <PageBackLink href={`/tenants/${tenantId}/purchases/suppliers`}>
        ← تامین‌کنندگان
      </PageBackLink>

      <div className="flex items-start justify-between gap-4 mb-6 flex-wrap">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">{supplier.name}</h1>
          <div className="mt-1 flex items-center gap-2 flex-wrap">
            <span className="text-xs text-[var(--text-tertiary)] font-mono">{supplier.code}</span>
            <Badge variant={supplier.is_active ? 'success' : 'warning'} size="sm" dot>
              {supplier.is_active ? 'فعال' : 'غیرفعال'}
            </Badge>
            <Badge variant="default" size="sm">
              {supplier.supplier_type === 'company' ? 'شرکت' : 'شخص'}
            </Badge>
          </div>
          {(supplier.phone || supplier.email) && (
            <p className="text-xs text-[var(--text-tertiary)] mt-1 tabular-nums" dir="ltr">
              {supplier.phone} {supplier.email && ` • ${supplier.email}`}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/purchases/suppliers/${supplierId}/statement`}>
            <Button variant="ghost" iconStart={<FileText size={14} />}>صورت‌حساب</Button>
          </Link>
          <Link href={`/tenants/${tenantId}/purchases/documents/new?type=invoice&supplier=${supplierId}`}>
            <Button variant="outline" iconStart={<Plus size={14} />}>فاکتور جدید</Button>
          </Link>
          <Link href={`/tenants/${tenantId}/purchases/payments/new?supplier=${supplierId}`}>
            <Button variant="primary" iconStart={<Wallet size={14} />}>پرداخت جدید</Button>
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard
          label="مانده پرداختنی"
          value={formatNumber(balance)}
          color={Number(balance) > 0 ? 'text-rose-600' : 'text-emerald-600'}
          bg={Number(balance) > 0 ? 'bg-rose-50' : 'bg-emerald-50'}
          icon={Number(balance) > 0 ? TrendingDown : TrendingUp}
        />
        <StatCard
          label="جمع خرید"
          value={formatNumber(totalPurchased)}
          color="text-blue-600" bg="bg-blue-50"
          icon={FileText}
        />
        <StatCard
          label="جمع پرداخت"
          value={formatNumber(totalPaid)}
          color="text-purple-600" bg="bg-purple-50"
          icon={Wallet}
        />
        <StatCard
          label="فاکتورها"
          value={String(docs.length)}
          color="text-amber-600" bg="bg-amber-50"
          icon={FileText}
          tabular={false}
        />
      </div>

      {/* Edit form */}
      <Card className="mb-6">
        <CardContent className="p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-4">ویرایش اطلاعات</h2>
          <SupplierForm tenantId={tenantId} mode="edit" supplier={supplier} accounts={accountsResult.data} />
        </CardContent>
      </Card>

      {/* Recent invoices */}
      <Card className="mb-6">
        <CardContent className="p-0">
          <div className="flex items-center justify-between p-4 border-b border-[var(--border-primary)]">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">آخرین فاکتورها ({docs.length})</h2>
            <Link href={`/tenants/${tenantId}/purchases/documents?supplier_id=${supplierId}`} className="text-xs text-[var(--color-brand-600)] hover:underline">
              همه ←
            </Link>
          </div>
          {docs.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">سندی ثبت نشده</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                  <tr className="border-b border-[var(--border-primary)]">
                    <th className="px-3 py-2 text-start">شماره</th>
                    <th className="px-3 py-2 text-start">نوع</th>
                    <th className="px-3 py-2 text-start">تاریخ</th>
                    <th className="px-3 py-2 text-end">مبلغ</th>
                    <th className="px-3 py-2 text-end">پرداخت‌شده</th>
                    <th className="px-3 py-2 text-start">وضعیت</th>
                  </tr>
                </thead>
                <tbody>
                  {docs.slice(0, 10).map((d) => (
                    <tr key={d.id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                      <td className="px-3 py-2">
                        <Link href={`/tenants/${tenantId}/purchases/documents/${d.id}`} className="font-mono tabular-nums text-[var(--color-brand-600)] hover:underline">
                          #{d.document_number}
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-xs text-[var(--text-secondary)]">{getPurchaseDocTypeLabel(d.document_type)}</td>
                      <td className="px-3 py-2 tabular-nums text-xs" dir="ltr">{d.document_date}</td>
                      <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(d.total_amount)}</td>
                      <td className="px-3 py-2 text-end tabular-nums text-emerald-600">{formatNumber(d.paid_amount)}</td>
                      <td className="px-3 py-2"><PurchaseStatusBadge status={d.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent payments */}
      <Card>
        <CardContent className="p-0">
          <div className="flex items-center justify-between p-4 border-b border-[var(--border-primary)]">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">آخرین پرداخت‌ها ({pays.length})</h2>
            <Link href={`/tenants/${tenantId}/purchases/payments?supplier_id=${supplierId}`} className="text-xs text-[var(--color-brand-600)] hover:underline">
              همه ←
            </Link>
          </div>
          {pays.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">پرداختی ثبت نشده</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                  <tr className="border-b border-[var(--border-primary)]">
                    <th className="px-3 py-2 text-start">شماره</th>
                    <th className="px-3 py-2 text-start">تاریخ</th>
                    <th className="px-3 py-2 text-start">روش</th>
                    <th className="px-3 py-2 text-end">مبلغ</th>
                    <th className="px-3 py-2 text-start">وضعیت</th>
                  </tr>
                </thead>
                <tbody>
                  {pays.slice(0, 10).map((p) => (
                    <tr key={p.id} className="border-b border-[var(--border-primary)] last:border-0 hover:bg-[var(--interactive-hover)]">
                      <td className="px-3 py-2">
                        <Link href={`/tenants/${tenantId}/purchases/payments/${p.id}`} className="font-mono tabular-nums text-[var(--color-brand-600)] hover:underline">
                          #{p.payment_number}
                        </Link>
                      </td>
                      <td className="px-3 py-2 tabular-nums text-xs" dir="ltr">{p.payment_date}</td>
                      <td className="px-3 py-2 text-xs">{getPaymentMethodLabel(p.method)}</td>
                      <td className="px-3 py-2 text-end tabular-nums font-medium">{formatNumber(p.amount)}</td>
                      <td className="px-3 py-2">
                        {p.is_voided ? <Badge variant="warning" size="sm">لغوشده</Badge> : <Badge variant="success" size="sm">ثبت شده</Badge>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </TenantModulePageContainer>
  );
}

function StatCard({
  label, value, color, bg, icon: Icon, tabular = true,
}: {
  label: string; value: string; color: string; bg: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  tabular?: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs text-[var(--text-tertiary)]">{label}</p>
          <div className={`w-7 h-7 rounded-md ${bg} ${color} flex items-center justify-center`}>
            <Icon size={14} />
          </div>
        </div>
        <p className={`text-xl font-bold ${tabular ? 'tabular-nums' : ''} mt-1 ${color}`}>{value}</p>
      </CardContent>
    </Card>
  );
}
