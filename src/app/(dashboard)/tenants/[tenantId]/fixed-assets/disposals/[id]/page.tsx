import Link from 'next/link';
import { ArrowRight, MinusCircle, TrendingUp, TrendingDown, FileText, Calendar, User } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getDisposalAction } from '@/features/fixedassets/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate } from '@/lib/utils';
import type { DisposalType } from '@/features/fixedassets/types';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'واگذاری' };

const TYPE_LABEL: Record<DisposalType, { label: string; variant: 'default' | 'info' | 'warning' | 'danger' }> = {
  sale:      { label: 'فروش',        variant: 'info' },
  scrap:     { label: 'اوراق',        variant: 'warning' },
  write_off: { label: 'معدوم‌سازی',   variant: 'danger' },
  transfer:  { label: 'انتقال',       variant: 'default' },
};

export default async function DisposalDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const result = await getDisposalAction(tenantId, id);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const d = result.data;
  const gainLoss = Number(d.gain_loss);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <MinusCircle size={20} className="text-[var(--text-tertiary)]" />
            <h1 className="text-2xl font-bold">واگذاری {d.asset_no}</h1>
            <Badge variant={TYPE_LABEL[d.disposal_type as DisposalType].variant} size="sm">
              {TYPE_LABEL[d.disposal_type as DisposalType].label}
            </Badge>
          </div>
          <p className="text-sm text-[var(--text-tertiary)] mt-1 flex items-center gap-1 flex-wrap">
            <span className="font-mono tabular-nums">{d.disposal_no}</span>
            <span>•</span>
            <Calendar size={12} />
            <span>{formatDate(d.disposal_date)}</span>
          </p>
        </div>
      </div>

      {/* خلاصه مالی */}
      <Card className="mb-5">
        <CardContent className="p-5">
          <h2 className="font-semibold mb-3">خلاصه مالی</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">بهای تمام‌شده</p>
              <p className="text-base font-medium tabular-nums mt-1">{formatNumber(d.acquisition_cost_snapshot)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">استهلاک انباشته</p>
              <p className="text-base font-medium tabular-nums mt-1 text-[var(--brand-danger)]">{formatNumber(d.accumulated_dep_snapshot)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">ارزش دفتری</p>
              <p className="text-base font-medium tabular-nums mt-1 text-[var(--brand-primary)]">{formatNumber(d.book_value_snapshot)}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">مبلغ واگذاری</p>
              <p className="text-base font-bold tabular-nums mt-1">{formatNumber(d.sale_amount)}</p>
            </div>
          </div>

          <div className={`rounded-md p-4 flex items-center justify-between ${
            gainLoss > 0
              ? 'bg-[var(--brand-success)]/10'
              : gainLoss < 0
                ? 'bg-[var(--brand-danger)]/10'
                : 'bg-[var(--bg-secondary)]'
          }`}>
            <div className="flex items-center gap-2 font-medium">
              {gainLoss > 0 ? (
                <><TrendingUp size={16} className="text-[var(--brand-success)]" /> سود واگذاری</>
              ) : gainLoss < 0 ? (
                <><TrendingDown size={16} className="text-[var(--brand-danger)]" /> زیان واگذاری</>
              ) : (
                <>بدون سود/زیان</>
              )}
            </div>
            <div className={`text-xl font-bold tabular-nums ${
              gainLoss > 0 ? 'text-[var(--brand-success)]' : gainLoss < 0 ? 'text-[var(--brand-danger)]' : ''
            }`}>
              {formatNumber(Math.abs(gainLoss))} <span className="text-sm font-normal">ریال</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* جزئیات */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card>
          <CardContent className="p-5">
            <h3 className="font-semibold mb-3">دارایی</h3>
            <dl className="space-y-2 text-sm">
              <Row label="شماره دارایی" value={
                <Link
                  href={`/tenants/${tenantId}/fixed-assets/assets/${d.asset_id}`}
                  className="text-[var(--brand-primary)] hover:underline font-mono tabular-nums"
                >
                  {d.asset_no}
                </Link>
              } />
              <Row label="نام" value={d.asset_name} />
              <Row label="گروه" value={d.category_name} />
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <FileText size={15} /> جزئیات واگذاری
            </h3>
            <dl className="space-y-2 text-sm">
              {d.buyer_name && (
                <Row label="خریدار" value={
                  <span className="flex items-center gap-1"><User size={11} /> {d.buyer_name}</span>
                } />
              )}
              {d.reason && <Row label="دلیل" value={d.reason} />}
              {d.journal_entry_id && (
                <Row label="سند حسابداری" value={
                  <span className="font-mono text-xs">شماره سند ثبت شده</span>
                } />
              )}
              <Row label="تاریخ ثبت" value={formatDate(d.created_at)} />
            </dl>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6">
        <Link
          href={`/tenants/${tenantId}/fixed-assets/disposals`}
          className="inline-flex items-center gap-1 text-sm text-[var(--brand-primary)] hover:underline"
        >
          <ArrowRight size={14} />
          بازگشت به فهرست واگذاری‌ها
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
