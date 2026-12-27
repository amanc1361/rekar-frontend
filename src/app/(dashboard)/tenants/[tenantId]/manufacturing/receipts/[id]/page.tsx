import Link from 'next/link';
import { ArrowRight, PackageCheck, Calendar, Warehouse, FileText, AlertTriangle, Printer } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getReceiptAction } from '@/features/manufacturing/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate } from '@/lib/utils';
import { ReceiptActions } from './ReceiptActions';
import type { ProductionReceiptStatus } from '@/features/manufacturing/types';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'رسید تولید' };

const STATUS_LABEL: Record<ProductionReceiptStatus, { label: string; variant: 'default' | 'success' | 'danger' }> = {
  draft:     { label: 'پیش‌نویس', variant: 'default' },
  posted:    { label: 'ثبت‌شده',   variant: 'success' },
  cancelled: { label: 'لغو شده',   variant: 'danger' },
};

export default async function ReceiptDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const result = await getReceiptAction(tenantId, id);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const r = result.data;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <PackageCheck size={20} className="text-[var(--text-tertiary)]" />
            <h1 className="text-2xl font-bold tabular-nums">{r.receipt_no}</h1>
            <Badge variant={STATUS_LABEL[r.status].variant} size="sm">
              {STATUS_LABEL[r.status].label}
            </Badge>
          </div>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            رسید تولید برای سفارش{' '}
            <Link
              href={`/tenants/${tenantId}/manufacturing/orders/${r.production_order_id}`}
              className="text-[var(--brand-primary)] hover:underline tabular-nums"
            >
              {r.order_no}
            </Link>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/manufacturing/receipts/${r.id}/print`} target="_blank">
            <Button variant="outline" iconStart={<Printer size={14} />}>چاپ</Button>
          </Link>
          <ReceiptActions tenantId={tenantId} receiptId={r.id} status={r.status} />
        </div>
      </div>

      {(r.output_kind === 'defective' || Number(r.defective_quantity || 0) > 0) && <Alert variant="warning">محصول معیوب · {r.defect_type === 'reworkable' ? 'قابل اصلاح' : 'غیرقابل اصلاح'} · {r.defect_reason}</Alert>}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">محصول</p>
            <p className="font-semibold mt-1">{r.product_name}</p>
            <p className="text-xs text-[var(--text-tertiary)] tabular-nums mt-0.5">{r.product_code}</p>
          </CardContent>
        </Card>
        {Number(r.defective_quantity || 0) > 0 && <Card><CardContent className="p-4"><p className="text-xs text-[var(--text-tertiary)]">تعداد معیوب</p><p className="text-lg font-bold tabular-nums mt-1">{formatNumber(r.defective_quantity || '0')}</p></CardContent></Card>}
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">{r.output_kind === 'defective' ? 'تعداد معیوب' : 'تعداد سالم'}</p>
            <p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-success)]">
              {formatNumber(r.quantity)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">ضایعات</p>
            <p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-danger)]">
              {Number(r.wasted_quantity) > 0 ? formatNumber(r.wasted_quantity) : '—'}
            </p>
          </CardContent>
        </Card>
        {r.unit_cost !== undefined && <>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">فی</p>
            <p className="text-lg font-bold tabular-nums mt-1">
              {Number(r.unit_cost) > 0 ? formatNumber(r.unit_cost) : '—'}
            </p>
          </CardContent>
        </Card>
        </>}
      </div>
      {r.actual_minutes != null && <p className="mb-4 text-sm">زمان واقعی تولید: {formatNumber(r.actual_minutes)} دقیقه</p>}

      <Card>
        <CardContent className="p-5">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="flex items-center gap-1 text-xs text-[var(--text-tertiary)] mb-1">
                <Calendar size={12} /> تاریخ رسید
              </div>
              <p>{formatDate(r.receipt_date)}</p>
            </div>
            <div>
              <div className="flex items-center gap-1 text-xs text-[var(--text-tertiary)] mb-1">
                <Warehouse size={12} /> انبار محصول
              </div>
              <p>{r.warehouse_name || '—'}</p>
            </div>
            {r.total_cost !== undefined &&             <div>
              <p className="text-xs text-[var(--text-tertiary)] mb-1">مبلغ کل</p>
              <p className="font-semibold tabular-nums">{formatNumber(r.total_cost)}</p>
            </div>}
          </div>
        </CardContent>
      </Card>

      {r.journal_entry_id && (
        <Alert variant="success" className="mt-4">
          <div className="flex items-center gap-2">
            <FileText size={14} />
            <span className="text-sm">سند حسابداری برای این رسید صادر شده است</span>
          </div>
        </Alert>
      )}

      {Number(r.wasted_quantity) > 0 && (
        <Alert variant="warning" className="mt-4">
          <div className="flex items-start gap-2">
            <AlertTriangle size={14} className="mt-0.5" />
            <div className="text-sm">
              <div>این رسید شامل <strong className="tabular-nums">{formatNumber(r.wasted_quantity)}</strong> واحد ضایعات است.</div>
              <div className="text-xs text-[var(--text-tertiary)] mt-1">
                ارزش ضایعات با همان نرخ بهای واحد در سند حسابداری به سرفصل «موجودی ضایعات» منتقل می‌شود.
              </div>
            </div>
          </div>
        </Alert>
      )}

      {r.notes && (
        <Card className="mt-4">
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)] mb-1">یادداشت</p>
            <p className="text-sm">{r.notes}</p>
          </CardContent>
        </Card>
      )}

      <div className="mt-6 flex items-center gap-3">
        <Link
          href={`/tenants/${tenantId}/manufacturing/receipts`}
          className="inline-flex items-center gap-1 text-sm text-[var(--brand-primary)] hover:underline"
        >
          <ArrowRight size={14} />
          بازگشت به فهرست رسیدها
        </Link>
      </div>
    </TenantModulePageContainer>
  );
}
