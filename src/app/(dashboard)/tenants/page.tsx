import type { Metadata } from 'next';
import Link from 'next/link';
import { ChevronLeft, Sparkles } from 'lucide-react';
import { TENANTS_COPY } from '@/constants/app';
import { DashboardPageContainer } from '@/components/layout';
import {
  Card, CardContent, Badge, Alert,
} from '@/components/ui';
import { F2ShortcutLinkButton } from '@/components/keyboard/F2ShortcutLinkButton';
import { listMyTenantsAction } from '@/features/tenant/actions';
import { TenantCardActions } from '@/features/tenant/components/TenantCardActions';
import { LeaveTenantButton } from '@/features/tenant/components/LeaveTenantButton';
import { formatRelative } from '@/lib/utils';

export const metadata: Metadata = { title: TENANTS_COPY.title };

export default async function TenantsPage() {
  // این صفحه همیشه فهرست شرکت‌هاست (افزودن، ویرایش، حذف). پرش مستقیم کاربر
  // تک‌شرکتی فقط پس از ورود است و در داشبورد انجام می‌شود.
  const result = await listMyTenantsAction();


  return (
    <DashboardPageContainer>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] tracking-tight">{TENANTS_COPY.title}</h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {TENANTS_COPY.description}
          </p>
        </div>
        <F2ShortcutLinkButton href="/tenants/new">
          {TENANTS_COPY.newTenant}
        </F2ShortcutLinkButton>
      </div>

      {result.status === 'error' && (
        <Alert variant="danger">{result.message}</Alert>
      )}

      {result.status === 'success' && result.data.length === 0 && (
        <Card className="bg-gradient-to-br from-[var(--bg-secondary)] to-[var(--bg-primary)]">
          <CardContent className="py-16 text-center max-w-md mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[var(--color-brand-500)] to-[var(--color-brand-700)] flex items-center justify-center mx-auto mb-5 shadow-lg">
              <Sparkles size={24} className="text-white" />
            </div>
            <h2 className="font-semibold text-[var(--text-primary)] mb-2">{TENANTS_COPY.emptyTitle}</h2>
            <p className="text-sm text-[var(--text-secondary)] mb-6 leading-relaxed">
              {TENANTS_COPY.emptyDescription}
            </p>
            <F2ShortcutLinkButton href="/tenants/new">
              {TENANTS_COPY.emptyAction}
            </F2ShortcutLinkButton>
          </CardContent>
        </Card>
      )}

      {result.status === 'success' && result.data.length > 0 && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {result.data.map((item) => (
            <Card key={item.tenant.id} className="group hover:border-[var(--border-secondary)] hover:shadow-md transition-all h-full">
              <Link href={`/tenants/${item.tenant.id}`} className="block">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between gap-3 mb-4">
                      <div className="min-w-0">
                        <h3 className="font-semibold text-[var(--text-primary)] tracking-tight truncate">
                          {item.tenant.name}
                        </h3>
                        {item.tenant.legal_name && (
                          <p className="text-xs text-[var(--text-secondary)] mt-1 truncate leading-relaxed">
                            {item.tenant.legal_name}
                          </p>
                        )}
                      </div>
                      {item.is_owner && <Badge variant="brand" dot>{TENANTS_COPY.ownerBadge}</Badge>}
                    </div>
                  <div className="mt-4 pt-4 border-t border-[var(--border-primary)] flex items-center justify-between text-xs">
                    <span className="text-[var(--text-tertiary)]">
                      {formatRelative(item.tenant.created_at)}
                    </span>
                    <span className="flex items-center gap-1 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors">
                      {TENANTS_COPY.enter}
                      <ChevronLeft size={12} />
                    </span>
                  </div>
                </CardContent>
              </Link>
              <div className="flex justify-end border-t border-[var(--border-primary)] px-3 py-1.5">
                {item.is_owner
                  ? <TenantCardActions tenantId={item.tenant.id} tenantName={item.tenant.name} />
                  : <LeaveTenantButton tenantId={item.tenant.id} tenantName={item.tenant.name} />}
              </div>
            </Card>
          ))}
        </div>
      )}
    </DashboardPageContainer>
  );
}
