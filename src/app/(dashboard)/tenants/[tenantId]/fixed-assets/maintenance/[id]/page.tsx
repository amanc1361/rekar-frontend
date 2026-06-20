import Link from 'next/link';
import { ArrowRight, Wrench, Calendar, User, PackageCheck, FileText } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getMaintenanceAction } from '@/features/fixedassets/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate } from '@/lib/utils';
import { DeleteMaintenanceButton } from './DeleteMaintenanceButton';
import type { MaintenanceType } from '@/features/fixedassets/types';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'تعمیر' };

const TYPE_LABEL: Record<MaintenanceType, { label: string; variant: 'default' | 'info' | 'warning' }> = {
  routine:    { label: 'نگه‌داری دوره‌ای', variant: 'default' },
  repair:     { label: 'تعمیر',           variant: 'info' },
  overhaul:   { label: 'اورهال',          variant: 'warning' },
  inspection: { label: 'بازرسی',          variant: 'default' },
};

export default async function MaintenanceDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const result = await getMaintenanceAction(tenantId, id);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const m = result.data;
  const canDelete = !m.journal_entry_id;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Wrench size={20} className="text-[var(--text-tertiary)]" />
            <h1 className="text-2xl font-bold">{m.description}</h1>
            <Badge variant={TYPE_LABEL[m.maintenance_type as MaintenanceType].variant} size="sm">
              {TYPE_LABEL[m.maintenance_type as MaintenanceType].label}
            </Badge>
            {m.capitalize && (
              <Badge variant="info" size="sm">
                <PackageCheck size={11} className="ml-1" /> سرمایه‌ای
              </Badge>
            )}
          </div>
          <p className="text-sm text-[var(--text-tertiary)] mt-1 flex items-center gap-1 flex-wrap">
            <span className="font-mono tabular-nums">{m.maintenance_no}</span>
            <span>•</span>
            <Calendar size={12} />
            <span>{formatDate(m.maintenance_date)}</span>
          </p>
        </div>
        {canDelete && (
          <DeleteMaintenanceButton tenantId={tenantId} id={m.id} maintNo={m.maintenance_no} />
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-5">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[var(--text-tertiary)]">هزینه</p>
            <p className="text-2xl font-bold tabular-nums mt-1">
              {formatNumber(m.cost)} <span className="text-sm font-normal text-[var(--text-tertiary)]">ریال</span>
            </p>
            {m.capitalize ? (
              <p className="text-xs text-[var(--brand-primary)] mt-2">
                ↑ به بهای تمام‌شده دارایی اضافه شد
              </p>
            ) : (
              <p className="text-xs text-[var(--text-tertiary)] mt-2">
                ↓ به حساب هزینه تعمیرات منظور شد
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[var(--text-tertiary)]">دارایی</p>
            <Link
              href={`/tenants/${tenantId}/fixed-assets/assets/${m.asset_id}`}
              className="text-[var(--brand-primary)] hover:underline font-bold text-base block mt-1"
            >
              {m.asset_no}
            </Link>
            <p className="text-sm text-[var(--text-tertiary)] mt-1">{m.asset_name}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <FileText size={15} /> جزئیات
          </h3>
          <dl className="space-y-2 text-sm">
            {m.vendor && (
              <Row label="تأمین‌کننده/تعمیرکار" value={m.vendor} />
            )}
            {m.performed_by_name && (
              <Row label="انجام‌دهنده داخلی" value={
                <span className="flex items-center gap-1"><User size={11} /> {m.performed_by_name}</span>
              } />
            )}
            {m.notes && <Row label="یادداشت" value={m.notes} />}
            {m.journal_entry_id && (
              <Row label="سند حسابداری" value="ثبت شده ✓" />
            )}
            <Row label="تاریخ ثبت" value={formatDate(m.created_at)} />
          </dl>
        </CardContent>
      </Card>

      <div className="mt-6">
        <Link
          href={`/tenants/${tenantId}/fixed-assets/maintenance`}
          className="inline-flex items-center gap-1 text-sm text-[var(--brand-primary)] hover:underline"
        >
          <ArrowRight size={14} />
          بازگشت به فهرست تعمیرات
        </Link>
      </div>
    </TenantModulePageContainer>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border-secondary)] pb-1.5 last:border-0">
      <dt className="text-[var(--text-tertiary)] text-xs">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
