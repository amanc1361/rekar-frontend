import Link from 'next/link';
import { Package, ClipboardList, ArrowLeftRight, PackageCheck, BarChart3 } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent } from '@/components/ui';
import { ProductionDashboardSummary } from '@/features/manufacturing/components/ProductionDashboardSummary';
import { getMyEntitlementsAction } from '@/features/subscription/actions';
import { ModuleLocked } from '@/components/layout/ModuleLocked';
import { buildFeatureGate } from '@/features/subscription/lib/entitlements';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'تولید' };

export default async function ManufacturingHub({ params }: Props) {
  const { tenantId } = await params;
  const entRes = await getMyEntitlementsAction(tenantId);
  const gate = buildFeatureGate(entRes.status === 'success' ? entRes.data : null);

  // ماژول خریداری نشده؟ به‌جای صفحه‌ی خالی، توضیح و راه خرید.
  if (gate.loaded && !gate.isModuleEnabled('PRD')) {
    return (
      <ModuleLocked
        tenantId={tenantId}
        moduleName="تولید"
        highlights={['فرمول ساخت و سفارش تولید', 'مصرف خودکار مواد اولیه', 'بهای تمام‌شده و تحلیل انحراف']}
      />
    );
  }
  const links = [
    {
      href: `/tenants/${tenantId}/manufacturing/boms`,
      icon: Package,
      title: 'فرمول‌های ساخت',
      description: 'تعریف ترکیب مواد اولیه برای ساخت محصولات',
      feat: 'prd.bom',
    },
    {
      href: `/tenants/${tenantId}/manufacturing/orders`,
      icon: ClipboardList,
      title: 'سفارش‌های تولید',
      description: 'برنامه‌ریزی و پیگیری سفارش‌های تولید',
      feat: 'prd.orders',
    },
    {
      href: `/tenants/${tenantId}/manufacturing/reports`,
      icon: BarChart3,
      title: 'گزارش‌های تولید',
      description: 'بهای تمام‌شده، تحلیل ضایعات، مصرف مواد، پیشرفت سفارش‌ها',
      feat: 'prd.reports',
    },
    {
      href: `/tenants/${tenantId}/manufacturing/material-issues`,
      icon: ArrowLeftRight,
      title: 'حواله‌های مصرف',
      description: 'فهرست حواله‌های صادر‌شده برای برداشت مواد اولیه',
      feat: 'prd.material_issues',
    },
    {
      href: `/tenants/${tenantId}/manufacturing/receipts`,
      icon: PackageCheck,
      title: 'رسیدهای تولید',
      description: 'فهرست رسیدهای ثبت‌شده برای محصولات تولیدی',
      feat: 'prd.receipts',
    },
  ].filter((l) => gate.isFeatureEnabled(l.feat));

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">تولید</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        مدیریت فرمول ساخت، سفارش تولید، حواله مصرف و رسید تولید
      </p>

      <ProductionDashboardSummary tenantId={tenantId} />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {links.map((l) => {
          const Icon = l.icon;
          return (
            <Link key={l.href} href={l.href} className="block hover:opacity-90 transition-opacity">
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[var(--bg-secondary)] text-[var(--brand-primary)]">
                      <Icon size={18} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold">{l.title}</h3>
                      <p className="text-sm text-[var(--text-tertiary)] mt-1">{l.description}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>
    </TenantModulePageContainer>
  );
}
