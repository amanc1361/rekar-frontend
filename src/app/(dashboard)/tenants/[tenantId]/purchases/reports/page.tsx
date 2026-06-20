import Link from 'next/link';
import {
  Calendar, Users, Package, AlertCircle, ChevronLeft,
} from 'lucide-react';
import { PageBackLink, TenantModulePageContainer } from '@/components/layout';
import { Card, CardContent, CardTitle, CardDescription } from '@/components/ui';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'گزارش‌های خرید' };

export default async function ReportsHubPage({ params }: Props) {
  const { tenantId } = await params;
  const reports = [
    { href: `/tenants/${tenantId}/purchases/reports/by-period`, icon: Calendar, title: 'خرید ماهیانه', description: 'روند خرید به تفکیک ماه — تعداد فاکتور، مبلغ، مالیات، مانده' },
    { href: `/tenants/${tenantId}/purchases/reports/top-suppliers`, icon: Users, title: 'تامین‌کنندهان برتر', description: 'رتبه‌بندی تامین‌کنندهان بر اساس جمع خرید' },
    { href: `/tenants/${tenantId}/purchases/reports/top-products`, icon: Package, title: 'کالاهای پرخرید', description: 'رتبه‌بندی کالاها بر اساس درآمد و تعداد' },
    { href: `/tenants/${tenantId}/purchases/reports/aging`, icon: AlertCircle, title: 'تحلیل سنی پرداختنی‌ها', description: 'دسته‌بندی مانده تامین‌کنندهان بر اساس روزهای معوق' },
  ];

  return (
    <TenantModulePageContainer>
      <PageBackLink href={`/tenants/${tenantId}/purchases`}>
        ← خرید
      </PageBackLink>
      <h1 className="text-2xl font-bold text-[var(--text-primary)] mt-1 mb-1">گزارش‌های خرید</h1>
      <p className="text-sm text-[var(--text-secondary)] mb-6">تحلیل عملکرد خرید، تامین‌کنندهان، و وضعیت پرداختنی‌ها</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reports.map((r) => (
          <Link key={r.href} href={r.href}>
            <Card className="hover:border-[var(--border-secondary)] transition-colors cursor-pointer">
              <CardContent className="flex items-start gap-4 p-5">
                <div className="w-10 h-10 rounded-md bg-[var(--bg-tertiary)] flex items-center justify-center text-[var(--text-primary)] shrink-0">
                  <r.icon size={20} />
                </div>
                <div className="flex-1">
                  <CardTitle>{r.title}</CardTitle>
                  <CardDescription className="mt-1">{r.description}</CardDescription>
                </div>
                <ChevronLeft size={16} className="text-[var(--text-tertiary)] shrink-0 mt-1" />
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </TenantModulePageContainer>
  );
}
