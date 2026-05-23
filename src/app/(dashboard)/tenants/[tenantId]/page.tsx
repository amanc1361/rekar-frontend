import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ChevronRight, ChevronLeft, Calendar, AlertCircle, type LucideIcon,
} from 'lucide-react';
import {
  TENANT_DETAIL_COPY,
  getTenantManagementSections,
  getTenantModuleSections,
} from '@/constants/app';
import { getTenantAction } from '@/features/tenant/actions';
import { Card, CardContent, Badge, Alert } from '@/components/ui';
import { formatDate } from '@/lib/utils';

export const metadata: Metadata = { title: TENANT_DETAIL_COPY.metadataTitle };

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

  const { tenant, settings, is_owner, active_fiscal_year } = result.data;

  return (
    <div className="max-w-6xl mx-auto py-8 px-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-[var(--text-tertiary)] mb-6">
        <Link href="/tenants" className="hover:text-[var(--text-primary)] transition-colors">
          {TENANT_DETAIL_COPY.breadcrumbsRoot}
        </Link>
        <ChevronRight size={12} className="rotate-180" />
        <span className="text-[var(--text-secondary)]">{tenant.name}</span>
      </nav>

      {/* Hero header */}
      <div className="flex items-start justify-between gap-4 mb-8 pb-8 border-b border-[var(--border-primary)]">
        <div className="flex items-start gap-4">
          <TenantLogo name={tenant.name} logoUrl={tenant.logo_url} />
          <div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">{tenant.name}</h1>
            {tenant.legal_name && (
              <p className="text-sm text-[var(--text-secondary)] mt-1">{tenant.legal_name}</p>
            )}
            <div className="mt-3 flex items-center gap-2 flex-wrap">
              {is_owner && <Badge variant="brand" dot>{TENANT_DETAIL_COPY.ownerBadge}</Badge>}
              {active_fiscal_year ? (
                <Badge variant="success" dot>
                  {TENANT_DETAIL_COPY.activeFiscalYear}: {active_fiscal_year.name}
                </Badge>
              ) : (
                <Badge variant="warning" dot>{TENANT_DETAIL_COPY.noActiveFiscalYear}</Badge>
              )}
            </div>
          </div>
        </div>
      </div>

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
              href={`/tenants/${tenantId}/accounting/fiscal-years/new`}
              className="text-xs font-medium text-[var(--text-primary)] hover:underline"
            >
              {TENANT_DETAIL_COPY.create}
            </Link>
          </CardContent>
        </Card>
      )}

      {/* Modules */}
      <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-tertiary)] mb-3">
        {TENANT_DETAIL_COPY.modulesTitle}
      </h2>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-8">
        {getTenantModuleSections(tenantId).map((section) => (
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

function TenantLogo({ name, logoUrl }: { name: string; logoUrl?: string | null }) {
  const baseClass = 'w-14 h-14 rounded-xl shadow-md shrink-0';

  if (logoUrl) {
    return (
      <div className={`${baseClass} overflow-hidden bg-[var(--bg-secondary)] border border-[var(--border-primary)]`}>
        <img
          src={logoUrl}
          alt={name}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <div className={`${baseClass} bg-gradient-to-br from-[var(--color-brand-500)] to-[var(--color-brand-700)] flex items-center justify-center text-white text-2xl font-bold`}>
      {name.charAt(0)}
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
