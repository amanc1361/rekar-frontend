import Link from 'next/link';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Button, Card, CardContent } from '@/components/ui';
import { Settings, ArrowRight } from 'lucide-react';
import { getMoadianSettingsAction } from '@/features/tax/moadian/actions';
import { requirePermission } from '@/features/rbac/server/guard';
import { isoToJalali, todayIsoDate } from '@/lib/utils/jalali';
import { SeasonalReportClient } from './SeasonalReportClient';

type Params = { tenantId: string };

export const metadata = { title: 'گزارش فصلی مؤدیان' };

export default async function SeasonalReportPage({ params }: { params: Promise<Params> }) {
  const { tenantId } = await params;
  await requirePermission(tenantId, 'moadian:submit:read', `/tenants/${tenantId}/sales`);

  const configResult = await getMoadianSettingsAction(tenantId);
  const config = configResult.status === 'success' ? configResult.data : null;

  // سال شمسی جاری برای پیش‌فرض انتخابگر
  const jalaliToday = isoToJalali(todayIsoDate());
  const currentYear = jalaliToday?.year ?? 1404;
  const currentQuarter = jalaliToday ? Math.floor((jalaliToday.month - 1) / 3) + 1 : 1;

  return (
    <TenantModulePageContainer>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <RouteBreadcrumbs tenantId={tenantId} />
            <h1 className="text-2xl font-bold">گزارش فصلی خرید و فروش</h1>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              خلاصه معاملات فصلی به تفکیک طرف معامله (ماده ۱۶۹ مکرر) و اظهارنامه ارزش افزوده
            </p>
          </div>
          <Link href={`/tenants/${tenantId}/tax/moadian`}>
            <Button variant="outline" iconStart={<ArrowRight size={14} />}>بازگشت به مؤدیان</Button>
          </Link>
        </div>

        {config && !config.is_active && (
          <Card>
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">توجه</p>
                  <p className="text-sm text-[var(--text-muted)] mt-1">
                    گزارش فصلی بر اساس اسناد فروش و خرید تأییدشده تهیه می‌شود و مستقل از
                    فعال بودن سرویس مؤدیان است.
                  </p>
                </div>
                <Link href={`/tenants/${tenantId}/tax/moadian/settings`}>
                  <Button variant="ghost" size="sm" iconStart={<Settings size={14} />}>تنظیمات</Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        <SeasonalReportClient tenantId={tenantId} currentYear={currentYear} currentQuarter={currentQuarter} />
      </div>
    </TenantModulePageContainer>
  );
}
