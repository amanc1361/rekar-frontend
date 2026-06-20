import Link from 'next/link';
import { ArrowRight, Wallet, User, Calendar, DollarSign, TrendingDown } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getLoanAction } from '@/features/payroll/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import { LoanActions } from './LoanActions';
import type { LoanType, LoanStatus } from '@/features/payroll/types';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'وام' };

const TYPE_LABEL: Record<LoanType, string> = {
  salary_advance: 'مساعده حقوق',
  personal:       'شخصی',
  emergency:      'ضروری',
  other:          'سایر',
};

const STATUS: Record<LoanStatus, { label: string; variant: 'default' | 'success' | 'danger' }> = {
  active:    { label: 'فعال',       variant: 'default' },
  paid_off:  { label: 'تسویه شده',   variant: 'success' },
  cancelled: { label: 'لغو شده',     variant: 'danger' },
};

export default async function LoanDetailPage({ params }: Props) {
  const { tenantId, id } = await params;
  const result = await getLoanAction(tenantId, id);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const l = result.data;
  const progress = l.installment_count > 0
    ? Math.round((l.paid_installments / l.installment_count) * 100)
    : 0;

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Wallet size={20} className="text-[var(--text-tertiary)]" />
            <h1 className="text-2xl font-bold tabular-nums">{l.loan_no}</h1>
            <Badge variant="default" size="sm">{TYPE_LABEL[l.loan_type]}</Badge>
            <Badge variant={STATUS[l.status].variant} size="sm">{STATUS[l.status].label}</Badge>
          </div>
          <p className="text-sm text-[var(--text-tertiary)] mt-1 flex items-center gap-1 flex-wrap">
            <User size={12} />
            <Link href={`/tenants/${tenantId}/payroll/employees/${l.employee_id}`} className="font-medium hover:underline">
              {l.employee_name}
            </Link>
            <span>•</span>
            <span className="tabular-nums">{l.employee_personnel_code}</span>
          </p>
        </div>
        <LoanActions tenantId={tenantId} loan={l} />
      </div>

      {l.status === 'paid_off' && (
        <Alert variant="success" className="mb-4">
          این وام به طور کامل تسویه شده است.
        </Alert>
      )}
      {l.status === 'cancelled' && (
        <Alert variant="warning" className="mb-4">
          این وام لغو شده است و اقساط آن از فیش حقوقی کسر نمی‌شود.
        </Alert>
      )}

      {/* آمار */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <DollarSign size={13} /> اصل وام
            </div>
            <p className="text-lg font-bold tabular-nums mt-1">{formatNumber(l.principal_amount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <DollarSign size={13} /> قسط ماهانه
            </div>
            <p className="text-lg font-bold tabular-nums mt-1">{formatNumber(l.installment_amount)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <Calendar size={13} /> اقساط پرداخت‌شده
            </div>
            <p className="text-lg font-bold tabular-nums mt-1">
              {toFa(l.paid_installments)} / {toFa(l.installment_count)}
            </p>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{toFa(progress)}٪ تکمیل</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <TrendingDown size={13} /> مانده اقساط
            </div>
            <p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-danger)]">{formatNumber(l.remaining_amount)}</p>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">{toFa(l.remaining_installments)} قسط</p>
          </CardContent>
        </Card>
      </div>

      {/* Progress bar */}
      <Card className="mb-5">
        <CardContent className="p-5">
          <h2 className="font-semibold mb-3">پیشرفت بازپرداخت</h2>
          <div className="w-full bg-[var(--bg-secondary)] rounded-full h-3 overflow-hidden">
            <div
              className="h-full bg-[var(--brand-primary)] transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="flex justify-between text-xs text-[var(--text-tertiary)] mt-2">
            <span>{toFa(l.paid_installments)} قسط پرداخت‌شده</span>
            <span>{toFa(l.installment_count)} قسط کل</span>
          </div>
        </CardContent>
      </Card>

      {/* Details */}
      <Card>
        <CardContent className="p-5">
          <h2 className="font-semibold mb-3">جزئیات</h2>
          <dl className="space-y-2 text-sm">
            <Row label="نوع وام" value={TYPE_LABEL[l.loan_type]} />
            <Row label="تاریخ شروع" value={formatDate(l.start_date)} />
            <Row label="تاریخ ثبت" value={formatDate(l.created_at)} />
          </dl>
          {l.notes && (
            <div className="mt-4 pt-4 border-t border-[var(--border-secondary)]">
              <h3 className="text-sm font-semibold mb-1">یادداشت</h3>
              <p className="text-sm">{l.notes}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mt-6">
        <Link
          href={`/tenants/${tenantId}/payroll/loans`}
          className="inline-flex items-center gap-1 text-sm text-[var(--brand-primary)] hover:underline"
        >
          <ArrowRight size={14} />
          بازگشت به فهرست وام‌ها
        </Link>
      </div>
    </TenantModulePageContainer>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border-secondary)] pb-1.5 last:border-0">
      <dt className="text-[var(--text-tertiary)] text-xs">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
