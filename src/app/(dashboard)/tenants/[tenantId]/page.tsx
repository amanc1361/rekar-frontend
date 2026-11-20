import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, ChevronLeft } from 'lucide-react';
import {
  TENANT_DETAIL_COPY,
  getTenantManagementSections,
  getTenantModuleSections,
} from '@/constants/app';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import { getWorkspaceNavigation } from '@/features/tenant/workspace-navigation';
import { QuickAccessPanel } from '@/features/tenant/components/WorkspaceShortcuts';
import { getTenantAction } from '@/features/tenant/actions';
import { Alert, Card, CardContent } from '@/components/ui';
import {
  DashboardPageContainer,
  ModuleCard,
  PageHeader,
  SectionHeader,
} from '@/components/layout';
import { ManagementOverview } from '@/features/tenant/components/ManagementOverview';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = { title: TENANT_DETAIL_COPY.metadataTitle };

type Props = {
  params: Promise<{ tenantId: string }>;
};

export default async function TenantDetailPage({ params }: Props) {
  const { tenantId } = await params;
  const [result, selectedYear, navigation] = await Promise.all([getTenantAction(tenantId), getActiveFiscalYearAction(tenantId), getWorkspaceNavigation(tenantId)]);

  if (result.status === 'error') {
    return (
      <DashboardPageContainer wide>
        <Alert variant="danger" title="خطا در بارگذاری">{result.message}</Alert>
      </DashboardPageContainer>
    );
  }

  const { tenant, settings } = result.data;
  const fiscalYear = selectedYear.status === 'success' ? selectedYear.data : result.data.active_fiscal_year;
  const allowed = new Set(navigation.links.map(link => link.href));
  const modules = getTenantModuleSections(tenantId).filter(section => allowed.has(section.href));
  const management = getTenantManagementSections(tenantId, settings.language).filter(section => allowed.has(section.href));

  return (
    <DashboardPageContainer wide>
      {/* Header + breadcrumb */}
      <PageHeader
        breadcrumbs={[
          { label: TENANT_DETAIL_COPY.breadcrumbsRoot, href: '/tenants' },
          { label: tenant.name },
        ]}
        title={tenant.name}
        className="mb-4"
      />

      <QuickAccessPanel />

      {/* Active fiscal year detail or alert */}
      {fiscalYear ? (
        <Card variant="elevated" className="mb-5 overflow-hidden">
          <CardContent className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--color-brand-50)] text-[var(--color-brand-700)]">
                <Calendar size={20} />
              </div>
              <div className="min-w-0">
                <div className="mb-1 flex items-center gap-2">
                  <p className="text-xs font-medium text-[var(--text-tertiary)]">
                    دوره مالی انتخاب‌شده
                  </p>
                </div>
                <p className="text-base font-semibold text-[var(--text-primary)] truncate">
                  {fiscalYear.name}
                </p>
                <div className="mt-2 inline-flex items-center gap-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-2.5 py-1 text-xs text-[var(--text-secondary)] tabular-nums">
                  <span>{formatDate(fiscalYear.start_date)}</span>
                  <span className="text-[var(--text-tertiary)]">تا</span>
                  <span>{formatDate(fiscalYear.end_date)}</span>
                </div>
              </div>
            </div>
            {allowed.has(`/tenants/${tenantId}/accounting/fiscal-years`) && <Link
              href={`/tenants/${tenantId}/accounting/fiscal-years`}
              className="text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1 transition-colors self-start sm:self-center"
            >
              {TENANT_DETAIL_COPY.manageFiscalYears}
              <ChevronLeft size={12} />
            </Link>}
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
            {allowed.has(`/tenants/${tenantId}/accounting/fiscal-years`) && <Link
              href={`/tenants/${tenantId}/accounting/fiscal-years`}
              className="shrink-0 text-xs font-medium text-[var(--text-primary)] hover:underline"
            >
              {TENANT_DETAIL_COPY.create}
            </Link>}
          </div>
        </Alert>
      )}

      {/* خلاصه‌ی مدیریتی — فقط وقتی دوره مالی فعال هست */}
      {fiscalYear && (
        <ManagementOverview tenantId={tenantId} fiscalYearId={fiscalYear.id} />
      )}

      {/* Modules */}
      {modules.length > 0 && <SectionHeader title={TENANT_DETAIL_COPY.modulesTitle} />}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
        {modules.map((section) => (
          <ModuleCard key={section.href} {...section} />
        ))}
      </div>

      {/* Management */}
      {management.length > 0 && <SectionHeader title={TENANT_DETAIL_COPY.managementTitle} />}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {management.map((section) => (
          <ModuleCard key={section.href} {...section} />
        ))}
      </div>
    </DashboardPageContainer>
  );
}
