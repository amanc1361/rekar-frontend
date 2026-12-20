import Link from 'next/link';
import { ArrowRight, ArrowLeftRight, Calendar, Hash, Warehouse, FileText, Printer } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getIssueAction } from '@/features/manufacturing/actions';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import { IssueActions } from './IssueActions';
import type { MaterialIssueStatus } from '@/features/manufacturing/types';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'حواله مصرف' };

const STATUS_LABEL: Record<MaterialIssueStatus, { label: string; variant: 'default' | 'success' | 'danger' }> = {
  draft:     { label: 'پیش‌نویس', variant: 'default' },
  posted:    { label: 'ثبت‌شده',   variant: 'success' },
  cancelled: { label: 'لغو شده',   variant: 'danger' },
};

export default async function IssueDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const result = await getIssueAction(tenantId, id);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const m = result.data;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <ArrowLeftRight size={20} className="text-[var(--text-tertiary)]" />
            <h1 className="text-2xl font-bold tabular-nums">{m.issue_no}</h1>
            <Badge variant={STATUS_LABEL[m.status].variant} size="sm">
              {STATUS_LABEL[m.status].label}
            </Badge>
          </div>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            حواله مصرف برای سفارش{' '}
            <Link
              href={`/tenants/${tenantId}/manufacturing/orders/${m.production_order_id}`}
              className="text-[var(--brand-primary)] hover:underline tabular-nums"
            >
              {m.order_no}
            </Link>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/manufacturing/material-issues/${m.id}/print`} target="_blank">
            <Button variant="outline" iconStart={<Printer size={14} />}>چاپ</Button>
          </Link>
          <IssueActions tenantId={tenantId} issueId={m.id} status={m.status} />
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <Calendar size={13} /> تاریخ صدور
            </div>
            <p className="font-semibold mt-1">{formatDate(m.issue_date)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <Warehouse size={13} /> انبار
            </div>
            <p className="font-semibold mt-1">{m.warehouse_name || '—'}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <Hash size={13} /> تعداد ماده
            </div>
            <p className="font-semibold tabular-nums mt-1">{toFa(m.items.length)}</p>
          </CardContent>
        </Card>
        {m.total_cost !== undefined && <>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">مبلغ کل</p>
            <p className="text-lg font-bold tabular-nums mt-1">{formatNumber(m.total_cost)}</p>
          </CardContent>
        </Card>
        </>}
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="px-5 py-3 border-b border-[var(--border-secondary)]">
            <h2 className="font-semibold">اقلام حواله</h2>
          </div>
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-2 w-12">#</th>
                <th className="text-right font-medium px-4 py-2">ماده</th>
                <th className="text-end font-medium px-4 py-2">مقدار</th>
                {m.total_cost !== undefined && <th className="text-end font-medium px-4 py-2">فی</th>}
                {m.total_cost !== undefined && <th className="text-end font-medium px-4 py-2">مبلغ کل</th>}
                <th className="text-right font-medium px-4 py-2">یادداشت</th>
              </tr>
            </thead>
            <tbody>
              {m.items.map((it, idx) => (
                <tr key={it.id} className="border-t border-[var(--border-secondary)]">
                  <td className="px-4 py-2.5 text-[var(--text-tertiary)] tabular-nums">{toFa(idx + 1)}</td>
                  <td className="px-4 py-2.5">
                    <div className="font-medium">{it.product_name}</div>
                    <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{it.product_code}</div>
                  </td>
                  <td className="px-4 py-2.5 text-end tabular-nums">
                    {formatNumber(it.quantity)} {it.unit}
                  </td>
                  {m.total_cost !== undefined && <td className="px-4 py-2.5 text-end tabular-nums">{formatNumber(it.unit_cost)}</td>}
                  {m.total_cost !== undefined && <td className="px-4 py-2.5 text-end tabular-nums font-semibold">{formatNumber(it.total_cost)}</td>}
                  <td className="px-4 py-2.5 text-[var(--text-tertiary)]">{it.notes || '—'}</td>
                </tr>
              ))}
              {m.total_cost !== undefined &&               <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-bold">
                <td colSpan={4} className="px-4 py-3">جمع کل</td>
                <td className="px-4 py-3 text-end tabular-nums">{formatNumber(m.total_cost)}</td>
                <td></td>
              </tr>}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {m.journal_entry_id && (
        <Alert variant="success" className="mt-4">
          <div className="flex items-center gap-2">
            <FileText size={14} />
            <span className="text-sm">سند حسابداری برای این حواله صادر شده است</span>
          </div>
        </Alert>
      )}

      {m.notes && (
        <Card className="mt-4">
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)] mb-1">یادداشت</p>
            <p className="text-sm">{m.notes}</p>
          </CardContent>
        </Card>
      )}

      <div className="mt-6 flex items-center gap-3">
        <Link
          href={`/tenants/${tenantId}/manufacturing/material-issues`}
          className="inline-flex items-center gap-1 text-sm text-[var(--brand-primary)] hover:underline"
        >
          <ArrowRight size={14} />
          بازگشت به فهرست حواله‌ها
        </Link>
      </div>
    </TenantModulePageContainer>
  );
}
