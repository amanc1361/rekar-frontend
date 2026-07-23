import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  FileText, Wallet, Plus, TrendingDown, TrendingUp,
} from 'lucide-react';
import {
  FormSection,
  PageBackLink,
  PageHeader,
  SectionHeader,
  TenantModulePageContainer,
} from '@/components/layout';
import {
  getSupplierAction, getSupplierBalanceAction,
  listPurchaseDocsAction, listPurchasePaymentsAction,
} from '@/features/purchases/actions';
import { listAccountsAction } from '@/features/accounting/actions';
import {
  Alert,
  Badge,
  Button,
  DataTable,
  EmptyState,
  StatCard,
  type DataTableColumn,
} from '@/components/ui';
import { formatNumber } from '@/lib/utils';
import { SupplierForm } from '../SupplierForm';
import { PurchaseStatusBadge } from '@/features/purchases/components/PurchaseStatusBadge';
import { getPurchaseDocTypeLabel, getPaymentMethodLabel } from '@/features/purchases/helpers';
import type { PurchaseDocument, PurchasePayment } from '@/types/api';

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

  const documentColumns: DataTableColumn<PurchaseDocument>[] = [
    {
      key: 'number',
      header: 'شماره',
      render: (document) => (
        <Link
          href={`/tenants/${tenantId}/purchases/documents/${document.id}`}
          className="font-mono tabular-nums text-[var(--color-brand-600)] hover:underline"
        >
          #{document.document_number}
        </Link>
      ),
    },
    {
      key: 'type',
      header: 'نوع',
      render: (document) => (
        <span className="text-xs text-[var(--text-secondary)]">
          {getPurchaseDocTypeLabel(document.document_type)}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'تاریخ',
      render: (document) => (
        <span className="text-xs tabular-nums" dir="ltr">
          {document.document_date}
        </span>
      ),
    },
    {
      key: 'total',
      header: 'مبلغ',
      numeric: true,
      render: (document) => (
        <span className="font-medium tabular-nums">
          {formatNumber(document.total_amount)}
        </span>
      ),
    },
    {
      key: 'paid',
      header: 'پرداخت‌شده',
      numeric: true,
      render: (document) => (
        <span className="tabular-nums text-[var(--success)]">
          {formatNumber(document.paid_amount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'وضعیت',
      render: (document) => <PurchaseStatusBadge status={document.status} />,
    },
  ];

  const paymentColumns: DataTableColumn<PurchasePayment>[] = [
    {
      key: 'number',
      header: 'شماره',
      render: (payment) => (
        <Link
          href={`/tenants/${tenantId}/purchases/payments/${payment.id}`}
          className="font-mono tabular-nums text-[var(--color-brand-600)] hover:underline"
        >
          #{payment.payment_number}
        </Link>
      ),
    },
    {
      key: 'date',
      header: 'تاریخ',
      render: (payment) => (
        <span className="text-xs tabular-nums" dir="ltr">
          {payment.payment_date}
        </span>
      ),
    },
    {
      key: 'method',
      header: 'روش',
      render: (payment) => (
        <span className="text-xs">{getPaymentMethodLabel(payment.method)}</span>
      ),
    },
    {
      key: 'amount',
      header: 'مبلغ',
      numeric: true,
      render: (payment) => (
        <span className="font-medium tabular-nums">
          {formatNumber(payment.amount)}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'وضعیت',
      render: (payment) =>
        payment.is_voided ? (
          <Badge variant="warning" size="sm">لغوشده</Badge>
        ) : (
          <Badge variant="success" size="sm">ثبت شده</Badge>
        ),
    },
  ];

  return (
    <TenantModulePageContainer>
      <PageBackLink href={`/tenants/${tenantId}/purchases/suppliers`}>
        ← تامین‌کنندگان
      </PageBackLink>

      <PageHeader
        title={supplier.name}
        className="mt-4 mb-6"
        meta={
          <>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-[var(--text-tertiary)]">
                {supplier.code}
              </span>
              <Badge variant={supplier.is_active ? 'success' : 'warning'} size="sm" dot>
                {supplier.is_active ? 'فعال' : 'غیرفعال'}
              </Badge>
              <Badge variant="default" size="sm">
                {supplier.supplier_type === 'company' ? 'شرکت' : 'شخص'}
              </Badge>
            </div>
            {(supplier.phone || supplier.email) && (
              <p
                className="mt-1 text-xs tabular-nums text-[var(--text-tertiary)]"
                dir="ltr"
              >
                {supplier.phone} {supplier.email && ` • ${supplier.email}`}
              </p>
            )}
          </>
        }
        actions={
          <>
          <Link href={`/tenants/${tenantId}/purchases/suppliers/${supplierId}/statement`}>
            <Button variant="ghost" iconStart={<FileText size={14} />}>صورت‌حساب</Button>
          </Link>
          <Link href={`/tenants/${tenantId}/purchases/documents/new?type=invoice&supplier=${supplierId}`}>
            <Button variant="outline" iconStart={<Plus size={14} />}>فاکتور جدید</Button>
          </Link>
          <Link href={`/tenants/${tenantId}/purchases/payments/new?supplier=${supplierId}`}>
            <Button variant="primary" iconStart={<Wallet size={14} />}>پرداخت جدید</Button>
          </Link>
          </>
        }
      />

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <StatCard
          label="مانده پرداختنی"
          value={formatNumber(balance)}
          icon={Number(balance) > 0 ? TrendingDown : TrendingUp}
          variant={Number(balance) > 0 ? 'danger' : 'success'}
        />
        <StatCard
          label="جمع خرید"
          value={formatNumber(totalPurchased)}
          icon={FileText}
          variant="info"
        />
        <StatCard
          label="جمع پرداخت"
          value={formatNumber(totalPaid)}
          icon={Wallet}
          variant="brand"
        />
        <StatCard
          label="فاکتورها"
          value={String(docs.length)}
          icon={FileText}
          variant="warning"
        />
      </div>

      {/* Edit form */}
      <FormSection title="ویرایش اطلاعات" className="mb-6">
        <SupplierForm
          tenantId={tenantId}
          mode="edit"
          supplier={supplier}
          accounts={accountsResult.data}
        />
      </FormSection>

      {/* Recent invoices */}
      <section className="mb-6">
        <SectionHeader
          title={`آخرین فاکتورها (${docs.length})`}
          actions={
            <Link
              href={`/tenants/${tenantId}/purchases/documents?supplier_id=${supplierId}`}
              className="text-xs text-[var(--color-brand-600)] hover:underline"
            >
              همه ←
            </Link>
          }
        />
        <DataTable
          columns={documentColumns}
          rows={docs.slice(0, 10)}
          rowKey={(document) => document.id}
          caption="آخرین فاکتورهای تأمین‌کننده"
          empty={
            <EmptyState
              icon={FileText}
              title="سندی ثبت نشده"
              className="py-8"
            />
          }
        />
      </section>

      {/* Recent payments */}
      <section>
        <SectionHeader
          title={`آخرین پرداخت‌ها (${pays.length})`}
          actions={
            <Link
              href={`/tenants/${tenantId}/purchases/payments?supplier_id=${supplierId}`}
              className="text-xs text-[var(--color-brand-600)] hover:underline"
            >
              همه ←
            </Link>
          }
        />
        <DataTable
          columns={paymentColumns}
          rows={pays.slice(0, 10)}
          rowKey={(payment) => payment.id}
          caption="آخرین پرداخت‌های تأمین‌کننده"
          empty={
            <EmptyState
              icon={Wallet}
              title="پرداختی ثبت نشده"
              className="py-8"
            />
          }
        />
      </section>
    </TenantModulePageContainer>
  );
}
