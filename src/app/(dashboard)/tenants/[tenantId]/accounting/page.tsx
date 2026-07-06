import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { RouteBreadcrumbs } from '@/components/layout';
import { ACCOUNTING_HUB_COPY, getAccountingHubSections } from '@/constants/app';
import { AccountingPageContainer } from '@/features/accounting/components/AccountingPageContainer';
import { getMyEntitlementsAction } from '@/features/subscription/actions';
import { buildFeatureGate } from '@/features/subscription/lib/entitlements';
import { Card, CardContent, CardTitle, CardDescription } from '@/components/ui';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = {
  title: ACCOUNTING_HUB_COPY.title,
};

export default async function AccountingHubPage({ params }: Props) {
  const { tenantId } = await params;

  const entRes = await getMyEntitlementsAction(tenantId);
  const gate = buildFeatureGate(entRes.status === 'success' ? entRes.data : null);
  const sections = getAccountingHubSections(tenantId).filter((s) => gate.isFeatureEnabled(s.featureCode));

  return (
    <AccountingPageContainer>
      <div className="mb-6">
        <RouteBreadcrumbs tenantId={tenantId} />
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">{ACCOUNTING_HUB_COPY.title}</h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {ACCOUNTING_HUB_COPY.description}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sections.map((s) => (
          <Link key={s.href} href={s.href}>
            <Card className="hover:border-[var(--border-secondary)] transition-colors cursor-pointer">
              <CardContent className="flex items-start gap-4 p-5">
                <div className="w-10 h-10 rounded-md bg-[var(--bg-tertiary)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
                  <s.icon size={20} />
                </div>
                <div className="flex-1">
                  <CardTitle>{s.title}</CardTitle>
                  <CardDescription className="mt-1">{s.description}</CardDescription>
                </div>
                <ChevronLeft size={16} className="text-[var(--text-tertiary)] shrink-0 mt-1" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </AccountingPageContainer>
  );
}
