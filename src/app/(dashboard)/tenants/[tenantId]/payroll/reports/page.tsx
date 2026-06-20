import Link from 'next/link';
import { Calendar, Shield, Receipt, Banknote, BarChart3 } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent } from '@/components/ui';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'گزارش‌های حقوق و دستمزد' };

export default async function ReportsHubPage({ params }: Props) {
  const { tenantId } = await params;

  const links = [
    {
      href: `/tenants/${tenantId}/payroll/reports/annual`,
      icon: BarChart3,
      title: 'خلاصه سالانه',
      description: 'جمع‌بست ماه‌به‌ماه حقوق، بیمه، مالیات و خالص پرداختی',
    },
    {
      href: `/tenants/${tenantId}/payroll/reports/insurance`,
      icon: Shield,
      title: 'لیست بیمه ماهانه (DSK)',
      description: 'گزارش بیمه تأمین اجتماعی + خروجی CSV استاندارد DSK',
    },
    {
      href: `/tenants/${tenantId}/payroll/reports/tax`,
      icon: Receipt,
      title: 'لیست مالیات ماهانه',
      description: 'گزارش مالیات حقوق + خروجی CSV (فرم ۸۶)',
    },
    {
      href: `/tenants/${tenantId}/payroll/reports/bank-payment`,
      icon: Banknote,
      title: 'فایل پرداخت بانکی',
      description: 'تولید فایل واریز دسته‌جمعی برای آپلود در بانک',
    },
  ];

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">گزارش‌های حقوق و دستمزد</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        گزارش‌های ماهانه و خروجی‌های قانونی برای ارسال به مراجع و بانک
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {links.map((l) => {
          const Icon = l.icon;
          return (
            <Link key={l.href} href={l.href} className="block hover:opacity-90 transition-opacity">
              <Card>
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[var(--bg-tertiary)] text-[var(--text-primary)]">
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
