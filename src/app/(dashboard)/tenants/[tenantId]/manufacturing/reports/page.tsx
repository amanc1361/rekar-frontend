import Link from 'next/link';
import { DollarSign, TrendingDown, Boxes, Activity } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent } from '@/components/ui';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'گزارش‌های تولید' };

export default async function ManufacturingReportsHub({ params }: Props) {
  const { tenantId } = await params;
  const links = [
    {
      href: `/tenants/${tenantId}/manufacturing/reports/production-cost`,
      icon: DollarSign,
      title: 'بهای تمام‌شده محصولات',
      description: 'میانگین هزینه‌ی تولید هر محصول در دوره',
    },
    {
      href: `/tenants/${tenantId}/manufacturing/reports/wastage`,
      icon: TrendingDown,
      title: 'تحلیل ضایعات',
      description: 'درصد ضایعات هر محصول در دوره',
    },
    {
      href: `/tenants/${tenantId}/manufacturing/reports/material-consumption`,
      icon: Boxes,
      title: 'مصرف مواد در دوره',
      description: 'مواد اولیه‌ی مصرف‌شده در حواله‌های دائم‌شده',
    },
    {
      href: `/tenants/${tenantId}/manufacturing/reports/in-progress`,
      icon: Activity,
      title: 'سفارش‌های در جریان',
      description: 'پیشرفت سفارش‌های در حال تولید',
    },
  ];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">گزارش‌های تولید</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        گزارش‌های تحلیلی برای رهگیری بهای تمام‌شده، ضایعات و پیشرفت تولید
      </p>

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
