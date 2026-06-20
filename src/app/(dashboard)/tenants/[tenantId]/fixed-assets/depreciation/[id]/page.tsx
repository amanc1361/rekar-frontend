import Link from 'next/link';
import { ArrowRight, ClipboardList, Calendar, Calculator, TrendingDown } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getDepPeriodAction, listDepLinesAction } from '@/features/fixedassets/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import { DepPeriodActions } from './DepPeriodActions';
import type { DepreciationPeriodStatus, DepreciationMethod } from '@/features/fixedassets/types';

type Props = {
  params: Promise<{ tenantId: string; id: string }>;
};

export const metadata = { title: 'دوره استهلاک' };

const JALALI_MONTHS = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
];

const STATUS_LABEL: Record<DepreciationPeriodStatus, { label: string; variant: 'default' | 'info' | 'success' }> = {
  open:       { label: 'باز',         variant: 'default' },
  calculated: { label: 'محاسبه‌شده',    variant: 'info' },
  finalized:  { label: 'قطعی‌شده',     variant: 'success' },
};

const METHOD_LABEL: Record<DepreciationMethod, string> = {
  straight_line:        'خطی',
  declining:            'نزولی',
  units_of_production:  'واحد تولید',
};

export default async function DepPeriodDetailPage({ params }: Props) {
  const { tenantId, id } = await params;

  const [periodR, linesR] = await Promise.all([
    getDepPeriodAction(tenantId, id),
    listDepLinesAction(tenantId, id),
  ]);

  if (periodR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{periodR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const p = periodR.data;
  const lines = linesR.status === 'success' ? linesR.data : [];
  const monthName = JALALI_MONTHS[p.month_jalali - 1];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      <div className="flex items-start justify-between gap-3 mt-1 mb-6 flex-wrap">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <ClipboardList size={20} className="text-[var(--text-tertiary)]" />
            <h1 className="text-2xl font-bold">{monthName} {toFa(p.year_jalali)}</h1>
            <Badge variant={STATUS_LABEL[p.status].variant} size="sm">
              {STATUS_LABEL[p.status].label}
            </Badge>
          </div>
          <p className="text-sm text-[var(--text-tertiary)] mt-1 flex items-center gap-1 flex-wrap">
            <span className="font-mono tabular-nums">{p.period_no}</span>
            <span>•</span>
            <Calendar size={12} />
            <span>پایان: {formatDate(p.end_date)}</span>
          </p>
        </div>
        <DepPeriodActions tenantId={tenantId} period={p} />
      </div>

      {p.status === 'finalized' && (
        <Alert variant="success" className="mb-4">
          این دوره قطعی شده و سند حسابداری اضافه شده است
          {p.finalized_at && (
            <> • در {formatDate(p.finalized_at)}</>
          )}
          .
        </Alert>
      )}

      {/* آمار */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-5">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <Calculator size={13} /> تعداد دارایی استهلاک‌شده
            </div>
            <p className="text-lg font-bold tabular-nums mt-1">{toFa(p.line_count)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <TrendingDown size={13} /> جمع استهلاک ماه
            </div>
            <p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-primary)]">{formatNumber(p.total_depreciation)}</p>
            <p className="text-xs text-[var(--text-tertiary)] mt-0.5">ریال</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-xs text-[var(--text-tertiary)]">
              <Calendar size={13} /> پایان دوره
            </div>
            <p className="text-lg font-bold tabular-nums mt-1">{formatDate(p.end_date)}</p>
          </CardContent>
        </Card>
      </div>

      {/* جدول lines */}
      <Card>
        <CardContent className="p-0">
          <div className="p-5 border-b border-[var(--border-secondary)]">
            <h2 className="font-semibold">سطرهای استهلاک</h2>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              {lines.length === 0
                ? 'هنوز محاسبه‌ای انجام نشده — از دکمه «محاسبه دسته‌جمعی» بالا استفاده کنید'
                : `${toFa(lines.length)} سطر استهلاک`}
            </p>
          </div>
          {lines.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                  <tr>
                    <th className="text-right font-medium px-3 py-3">شماره دارایی</th>
                    <th className="text-right font-medium px-3 py-3">نام دارایی</th>
                    <th className="text-right font-medium px-3 py-3">گروه</th>
                    <th className="text-center font-medium px-3 py-3">روش</th>
                    <th className="text-end font-medium px-3 py-3">ارزش دفتری ابتدا</th>
                    <th className="text-end font-medium px-3 py-3">استهلاک ماه</th>
                    <th className="text-end font-medium px-3 py-3">ارزش دفتری پایان</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((l) => (
                    <tr key={l.id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                      <td className="px-3 py-2.5 font-mono text-xs tabular-nums">
                        <Link
                          href={`/tenants/${tenantId}/fixed-assets/assets/${l.asset_id}`}
                          className="text-[var(--brand-primary)] hover:underline"
                        >
                          {l.asset_no}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5">{l.asset_name}</td>
                      <td className="px-3 py-2.5 text-[var(--text-tertiary)]">{l.category_name}</td>
                      <td className="px-3 py-2.5 text-center text-xs">{METHOD_LABEL[l.method_used]}</td>
                      <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(l.opening_book_value)}</td>
                      <td className="px-3 py-2.5 text-end tabular-nums font-bold text-[var(--brand-danger)]">{formatNumber(l.depreciation_amount)}</td>
                      <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(l.closing_book_value)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-[var(--border-primary)] bg-[var(--bg-secondary)] font-bold">
                    <td className="px-3 py-3" colSpan={5}>جمع</td>
                    <td className="px-3 py-3 text-end tabular-nums text-[var(--brand-primary)]">{formatNumber(p.total_depreciation)}</td>
                    <td className="px-3 py-3"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div className="mt-6">
        <Link
          href={`/tenants/${tenantId}/fixed-assets/depreciation`}
          className="inline-flex items-center gap-1 text-sm text-[var(--brand-primary)] hover:underline"
        >
          <ArrowRight size={14} />
          بازگشت به فهرست دوره‌ها
        </Link>
      </div>
    </TenantModulePageContainer>
  );
}
