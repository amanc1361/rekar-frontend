import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ChevronLeft, Calendar, AlertCircle, type LucideIcon,
} from 'lucide-react';
import {
  TENANT_DETAIL_COPY,
  getTenantManagementSections,
  getTenantModuleSections,
  type HubSection,
} from '@/constants/app';
import { getMyEntitlementsAction } from '@/features/subscription/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { Card, CardContent, Alert } from '@/components/ui';
import { ManagementOverview } from '@/features/tenant/components/ManagementOverview';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = { title: TENANT_DETAIL_COPY.metadataTitle };

// filterByEntitlements — حذف ماژول‌هایی که برای این شرکت خاموش‌اند.
// اگر entitlements بارگیری نشود (خطا)، همه نمایش داده می‌شوند (تخریب آرام).
async function filterByEntitlements(tenantId: string, sections: HubSection[]): Promise<HubSection[]> {
  const result = await getMyEntitlementsAction(tenantId);
  if (result.status === 'error') return sections;
  const enabled = new Map(result.data.map((m) => [m.code, m.enabled]));
  return sections.filter((s) => {
    if (!s.moduleCode) return true; // بخش‌های بدون کد همیشه نمایش داده می‌شوند
    const e = enabled.get(s.moduleCode);
    return e === undefined ? true : e; // اگر کد در entitlements نبود، نمایش بده
  });
}

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function TenantDetailPage({ params }: Props) {
  const { tenantId } = await params;
  const result = await getTenantAction(tenantId);

  if (result.status === 'error') {
    return (
      <div className="max-w-2xl mx-auto py-6 px-4">
        <Alert variant="danger" title="خطا در بارگذاری">{result.message}</Alert>
      </div>
    );
  }

  const { tenant, settings, active_fiscal_year } = result.data;

  return (
    <div className="max-w-6xl mx-auto py-8 px-6">
      {/* Breadcrumb */}
      <nav aria-label="مسیر صفحه" className="route-breadcrumbs mb-6">
        <ol>
          <li>
            <Link href="/tenants" className="route-breadcrumb-link">
              {TENANT_DETAIL_COPY.breadcrumbsRoot}
            </Link>
          </li>
          <li>
            <span className="route-breadcrumb-separator">/</span>
            <span aria-current="page" className="route-breadcrumb-current">
              {tenant.name}
            </span>
          </li>
        </ol>
      </nav>

      {/* Active fiscal year detail or alert */}
      {active_fiscal_year ? (
        <Card className="mb-8 bg-[var(--bg-primary)]">
          <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-12 h-12 rounded-lg bg-[var(--bg-tertiary)] text-[var(--text-secondary)] flex items-center justify-center shrink-0">
                <Calendar size={20} />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--text-tertiary)] mb-1">
                  {TENANT_DETAIL_COPY.activeFiscalYear}
                </p>
                <p className="text-base font-semibold text-[var(--text-primary)] truncate">
                  {active_fiscal_year.name}
                </p>
                <div className="mt-2 inline-flex items-center gap-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-2.5 py-1 text-xs text-[var(--text-secondary)] tabular-nums">
                  <span>{formatDate(active_fiscal_year.start_date)}</span>
                  <span className="text-[var(--text-tertiary)]">تا</span>
                  <span>{formatDate(active_fiscal_year.end_date)}</span>
                </div>
              </div>
            </div>
            <Link
              href={`/tenants/${tenantId}/accounting/fiscal-years`}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-colors self-start sm:self-center"
            >
              {TENANT_DETAIL_COPY.manageFiscalYears}
              <ChevronLeft size={12} />
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card className="mb-8 border-[var(--warning-border)] bg-[var(--warning-bg)]">
          <CardContent className="p-5 flex items-center gap-4">
            <AlertCircle size={20} className="text-[var(--warning)] shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium text-[var(--text-primary)]">{TENANT_DETAIL_COPY.noFiscalYearTitle}</p>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {TENANT_DETAIL_COPY.noFiscalYearDescription}
              </p>
            </div>
            <Link
              href={`/tenants/${tenantId}/accounting/fiscal-years`}
              className="text-xs font-medium text-[var(--text-primary)] hover:underline"
            >
              {TENANT_DETAIL_COPY.create}
            </Link>
          </CardContent>
        </Card>
      )}

      {/* خلاصه‌ی مدیریتی — فقط وقتی دوره مالی فعال هست */}
      {active_fiscal_year && (
        <ManagementOverview tenantId={tenantId} fiscalYearId={active_fiscal_year.id} />
      )}

      {/* Modules */}
      <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-3">
        {TENANT_DETAIL_COPY.modulesTitle}
      </h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
        {(await filterByEntitlements(tenantId, getTenantModuleSections(tenantId))).map((section) => (
          <ModuleCard key={section.href} {...section} />
        ))}
      </div>

      {/* Management */}
      <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-3">
        {TENANT_DETAIL_COPY.managementTitle}
      </h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {getTenantManagementSections(tenantId, settings.language).map((section) => (
          <ModuleCard key={section.href} {...section} />
        ))}
      </div>
    </div>
  );
}

function ModuleCard({
  href, icon: Icon, title, description, variant = 'default',
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description: string;
  variant?: 'default' | 'muted';
}) {
  return (
    <Link href={href} className="group">
      <Card className="h-full hover:border-[var(--border-secondary)] hover:shadow-md group-hover:bg-[var(--bg-secondary)] transition-all">
        <CardContent className="p-5 flex items-start gap-3">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
            variant === 'muted'
              ? 'bg-[var(--bg-tertiary)] text-[var(--text-secondary)]'
              : 'bg-[var(--color-brand-50)] text-[var(--color-brand-700)] group-hover:bg-[var(--color-brand-100)]'
          }`}>
            <Icon size={20} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-[var(--text-primary)] tracking-tight">{title}</h3>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">{description}</p>
          </div>
          <ChevronLeft size={14} className="text-[var(--text-tertiary)] shrink-0 mt-1 group-hover:text-[var(--text-primary)] transition-colors" />
        </CardContent>
      </Card>
    </Link>
  );
}
