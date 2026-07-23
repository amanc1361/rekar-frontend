import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, ChevronLeft } from 'lucide-react';
import {
  TENANT_DETAIL_COPY,
  getTenantManagementSections,
  getTenantModuleSections,
  type HubSection,
} from '@/constants/app';
import { getMyEntitlementsAction } from '@/features/subscription/actions';
import { getTenantAction } from '@/features/tenant/actions';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import {
  DashboardPageContainer,
  ModuleCard,
  PageHeader,
  SectionHeader,
} from '@/components/layout';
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
      <DashboardPageContainer>
        <Alert variant="danger" title="خطا در بارگذاری">{result.message}</Alert>
      </DashboardPageContainer>
    );
  }

  const { tenant, settings, active_fiscal_year } = result.data;
  const modules = await filterByEntitlements(
    tenantId,
    getTenantModuleSections(tenantId)
  );

  return (
    <DashboardPageContainer>
      {/* Header + breadcrumb */}
      <PageHeader
        breadcrumbs={[
          { label: TENANT_DETAIL_COPY.breadcrumbsRoot, href: '/tenants' },
          { label: tenant.name },
        ]}
        title={tenant.name}
      />

      {/* Active fiscal year detail or alert */}
      {active_fiscal_year ? (
        <Card variant="elevated" className="mb-8 overflow-hidden">
          <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--color-brand-50)] text-[var(--color-brand-700)]">
                <Calendar size={20} />
              </div>
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-2">
                  <p className="text-xs font-medium text-[var(--text-tertiary)]">
                    {TENANT_DETAIL_COPY.activeFiscalYear}
                  </p>
                  <Badge variant="success" dot>فعال</Badge>
                </div>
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
        <Alert
          variant="warning"
          title={TENANT_DETAIL_COPY.noFiscalYearTitle}
          className="mb-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p>{TENANT_DETAIL_COPY.noFiscalYearDescription}</p>
            <Link
              href={`/tenants/${tenantId}/accounting/fiscal-years`}
              className="shrink-0 text-xs font-medium text-[var(--text-primary)] hover:underline"
            >
              {TENANT_DETAIL_COPY.create}
            </Link>
          </div>
        </Alert>
      )}

      {/* خلاصه‌ی مدیریتی — فقط وقتی دوره مالی فعال هست */}
      {active_fiscal_year && (
        <ManagementOverview tenantId={tenantId} fiscalYearId={active_fiscal_year.id} />
      )}

      {/* Modules */}
      <SectionHeader title={TENANT_DETAIL_COPY.modulesTitle} />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
        {modules.map((section) => (
          <ModuleCard key={section.href} {...section} />
        ))}
      </div>

      {/* Management */}
      <SectionHeader title={TENANT_DETAIL_COPY.managementTitle} />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {getTenantManagementSections(tenantId, settings.language).map((section) => (
          <ModuleCard key={section.href} {...section} />
        ))}
      </div>
    </DashboardPageContainer>
  );
}
