import Link from 'next/link';
import { ArrowLeftRight } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { listIssuesAction } from '@/features/manufacturing/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate } from '@/lib/utils';
import type { MaterialIssueStatus } from '@/features/manufacturing/types';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'حواله‌های مصرف' };

function StatusBadge({ status }: { status: MaterialIssueStatus }) {
  const labels: Record<MaterialIssueStatus, { label: string; variant: 'default' | 'success' | 'danger' }> = {
    draft:     { label: 'پیش‌نویس', variant: 'default' },
    posted:    { label: 'ثبت‌شده',   variant: 'success' },
    cancelled: { label: 'لغو شده',   variant: 'danger' },
  };
  const { label, variant } = labels[status];
  return <Badge variant={variant} size="sm">{label}</Badge>;
}

export default async function IssuesListPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await listIssuesAction(tenantId, { per_page: 100 });

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const items = result.data.data ?? [];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">حواله‌های مصرف</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        فهرست همه‌ی حواله‌های مصرف صادر‌شده — برای ایجاد حواله جدید، از صفحه‌ی سفارش تولید وارد شوید
      </p>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <ArrowLeftRight size={22} className="text-[var(--text-tertiary)]" />
            </div>
            <h3 className="mt-4 text-base font-semibold">هنوز حواله‌ای صادر نشده</h3>
            <p className="mt-2 text-sm text-[var(--text-tertiary)] max-w-md mx-auto">
              حواله‌های مصرف در صفحه‌ی هر سفارش تولید قابل ایجاد‌اند.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
              <tr>
                <th className="text-right font-medium px-4 py-3">شماره حواله</th>
                <th className="text-right font-medium px-4 py-3">سفارش</th>
                <th className="text-right font-medium px-4 py-3">تاریخ</th>
                <th className="text-end font-medium px-4 py-3">مبلغ کل</th>
                <th className="text-right font-medium px-4 py-3">انبار</th>
                <th className="text-center font-medium px-4 py-3">وضعیت</th>
              </tr>
            </thead>
            <tbody>
              {items.map((m) => (
                <tr key={m.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    <Link
                      href={`/tenants/${tenantId}/manufacturing/material-issues/${m.id}`}
                      className="text-[var(--brand-primary)] hover:underline"
                    >
                      {m.issue_no}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums">
                    <Link
                      href={`/tenants/${tenantId}/manufacturing/orders/${m.production_order_id}`}
                      className="text-[var(--text-secondary)] hover:underline"
                    >
                      {m.order_no}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">{formatDate(m.issue_date)}</td>
                  <td className="px-4 py-3 text-end tabular-nums">{formatNumber(m.total_cost)}</td>
                  <td className="px-4 py-3 text-[var(--text-tertiary)]">{m.warehouse_name || '—'}</td>
                  <td className="px-4 py-3 text-center"><StatusBadge status={m.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </TenantModulePageContainer>
  );
}
