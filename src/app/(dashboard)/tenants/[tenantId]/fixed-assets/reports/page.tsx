import Link from 'next/link';
import { FileSpreadsheet, Clock, MinusCircle } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent } from '@/components/ui';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'گزارش‌های دارایی ثابت' };

export default async function ReportsHubPage({ params }: Props) {
  const { tenantId } = await params;

  const links = [
    {
      href: `/tenants/${tenantId}/fixed-assets/reports/register`,
      icon: FileSpreadsheet,
      title: 'دفتر دارایی‌ها (Register)',
      description: 'لیست کامل دارایی‌ها با بها، استهلاک و ارزش دفتری',
    },
    {
      href: `/tenants/${tenantId}/fixed-assets/reports/aging`,
      icon: Clock,
      title: 'تحلیل سنی دارایی‌ها',
      description: 'گروه‌بندی دارایی‌ها بر اساس عمر (۰-۱، ۱-۳، ۳-۵، ۵-۱۰، ۱۰+ سال)',
    },
    {
      href: `/tenants/${tenantId}/fixed-assets/reports/disposals`,
      icon: MinusCircle,
      title: 'خلاصه واگذاری‌ها',
      description: 'گزارش واگذاری‌ها در بازه تاریخ + جمع سود/زیان',
    },
  ];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">گزارش‌های دارایی ثابت</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        گزارش‌های مدیریتی و حسابرسی برای دارایی‌های ثابت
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
