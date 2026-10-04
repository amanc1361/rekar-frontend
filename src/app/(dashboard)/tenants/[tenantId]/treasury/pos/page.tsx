import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { getStatsAction, getDailySummaryAction } from '@/features/pos/actions';
import { Alert, Card, CardContent, Button, Badge } from '@/components/ui';
import { PrintButton } from '@/components/print';
import Link from 'next/link';
import { CreditCard, ArrowRight, Plus, Cog, Receipt, TrendingUp, Clock, AlertTriangle, CheckCircle2, Wallet, Landmark } from 'lucide-react';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';

type Props = {
  params: Promise<{ tenantId: string }>;
};

export const metadata = { title: 'POS — دستگاه‌های کارت‌خوان' };

export default async function POSHubPage({ params }: Props) {
  const { tenantId } = await params;
  const [statsR, summaryR] = await Promise.all([
    getStatsAction(tenantId),
    getDailySummaryAction(tenantId),
  ]);

  if (statsR.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{statsR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const stats = statsR.data;
  const summary = summaryR.status === 'success' ? summaryR.data : [];

  // group summary by date
  const byDate = summary.reduce((acc, s) => {
    const arr = acc.get(s.transaction_date) || [];
    arr.push(s);
    acc.set(s.transaction_date, arr);
    return acc;
  }, new Map<string, typeof summary>());
  const dates = Array.from(byDate.keys()).sort().reverse().slice(0, 10);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />

      {/* Header */}
      <div className="flex items-start justify-between mt-1 mb-6 gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            دستگاه‌های POS
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            مدیریت تراکنش‌های کارت‌خوان و تسویه با بانک
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PrintButton filename="pos-dashboard" />
          <Link href={`/tenants/${tenantId}/treasury/pos/settings`}>
            <Button variant="ghost" iconStart={<Cog size={14} />}>تنظیمات</Button>
          </Link>
          <Link href={`/tenants/${tenantId}/treasury/pos/cash-boxes`}>
            <Button variant="ghost" iconStart={<Wallet size={14} />}>صندوق‌ها</Button>
          </Link>
          <Link href={`/tenants/${tenantId}/treasury/pos/bank-accounts`}>
            <Button variant="ghost" iconStart={<Landmark size={14} />}>حساب‌های بانکی</Button>
          </Link>
          <Link href={`/tenants/${tenantId}/treasury/pos/devices`}>
            <Button variant="ghost" iconStart={<CreditCard size={14} />}>دستگاه‌ها</Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-md bg-[var(--info-bg,#dbeafe)] text-[var(--info,#1e40af)]">
                <CreditCard size={14} />
              </div>
              <Badge variant="default" size="sm">{toFa(stats.active_devices)}</Badge>
            </div>
            <p className="text-xs text-[var(--text-tertiary)]">دستگاه فعال</p>
            <p className="text-xl font-bold tabular-nums mt-1">
              {toFa(stats.active_devices)} / {toFa(stats.total_devices)}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-md bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]">
                <TrendingUp size={14} />
              </div>
              <Badge variant="success" size="sm">امروز</Badge>
            </div>
            <p className="text-xs text-[var(--text-tertiary)]">فروش امروز</p>
            <p className="text-xl font-bold tabular-nums mt-1">{formatNumber(stats.todays_amount)}</p>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              {toFa(stats.todays_transactions)} تراکنش
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 rounded-md bg-[var(--info-bg,#dbeafe)] text-[var(--info,#1e40af)]">
                <Receipt size={14} />
              </div>
            </div>
            <p className="text-xs text-[var(--text-tertiary)]">فروش این ماه</p>
            <p className="text-xl font-bold tabular-nums mt-1">{formatNumber(stats.month_amount)}</p>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              {toFa(stats.month_transactions)} تراکنش
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className={`p-2 rounded-md ${
                stats.oldest_pending_days > 3
                  ? 'bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]'
                  : 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]'
              }`}>
                {stats.oldest_pending_days > 3 ? <AlertTriangle size={14} /> : <Clock size={14} />}
              </div>
              {stats.oldest_pending_days > 3 && (
                <Badge variant="danger" size="sm">{toFa(stats.oldest_pending_days)} روز</Badge>
              )}
            </div>
            <p className="text-xs text-[var(--text-tertiary)]">در انتظار تسویه</p>
            <p className="text-xl font-bold tabular-nums mt-1">{formatNumber(stats.pending_amount)}</p>
            <p className="text-xs text-[var(--text-tertiary)] mt-1">
              {toFa(stats.pending_transactions)} تراکنش
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-6">
        <Link href={`/tenants/${tenantId}/treasury/pos/transactions`}>
          <Card className="hover:bg-[var(--bg-secondary)]/30 transition-colors cursor-pointer">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2.5 rounded-md bg-[var(--info-bg,#dbeafe)] text-[var(--info,#1e40af)]">
                <Receipt size={18} />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm">تراکنش‌ها</p>
                <p className="text-xs text-[var(--text-tertiary)]">ثبت و مشاهده تراکنش‌های POS</p>
              </div>
              <ArrowRight size={14} className="text-[var(--text-tertiary)]" />
            </CardContent>
          </Card>
        </Link>

        <Link href={`/tenants/${tenantId}/treasury/pos/settlements`}>
          <Card className="hover:bg-[var(--bg-secondary)]/30 transition-colors cursor-pointer">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2.5 rounded-md bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]">
                <CheckCircle2 size={18} />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm">تسویه‌ها</p>
                <p className="text-xs text-[var(--text-tertiary)]">تطبیق تراکنش POS با واریز بانک</p>
              </div>
              <ArrowRight size={14} className="text-[var(--text-tertiary)]" />
            </CardContent>
          </Card>
        </Link>

        <Link href={`/tenants/${tenantId}/treasury/pos/settlements/new`}>
          <Card className="hover:bg-[var(--bg-secondary)]/30 transition-colors cursor-pointer">
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2.5 rounded-md bg-[var(--bg-secondary)] text-[var(--text-primary)]">
                <Plus size={18} />
              </div>
              <div className="flex-1">
                <p className="font-semibold text-sm">تسویه جدید</p>
                <p className="text-xs text-[var(--text-tertiary)]">تطبیق دستی تراکنش‌های روز</p>
              </div>
              <ArrowRight size={14} className="text-[var(--text-tertiary)]" />
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Daily Summary */}
      <Card>
        <CardContent className="p-4">
          <h3 className="font-semibold text-sm mb-3">خلاصه روزانه (۱۰ روز اخیر)</h3>
          {dates.length === 0 ? (
            <p className="text-sm text-[var(--text-tertiary)] py-6 text-center">
              تراکنشی برای نمایش وجود ندارد
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-[var(--text-tertiary)] bg-[var(--bg-secondary)]">
                  <tr>
                    <th className="p-2 text-start">تاریخ</th>
                    <th className="p-2 text-start">دستگاه</th>
                    <th className="p-2 text-end">تعداد</th>
                    <th className="p-2 text-end">جمع کل</th>
                    <th className="p-2 text-end">در انتظار</th>
                    <th className="p-2 text-end">تسویه شده</th>
                  </tr>
                </thead>
                <tbody>
                  {dates.map((date) => (
                    byDate.get(date)?.map((s, idx) => (
                      <tr key={`${date}-${s.device_id}`}
                          className="border-b border-[var(--border-primary)] last:border-0">
                        <td className="p-2 text-xs tabular-nums" dir="ltr">
                          {idx === 0 ? formatIsoJalali(date) : ''}
                        </td>
                        <td className="p-2 text-xs">{s.device_name}</td>
                        <td className="p-2 text-end tabular-nums text-xs">{toFa(s.transaction_count)}</td>
                        <td className="p-2 text-end tabular-nums font-medium">{formatNumber(s.total_amount)}</td>
                        <td className="p-2 text-end tabular-nums text-[var(--warning)]">
                          {Number(s.pending_amount) > 0 ? formatNumber(s.pending_amount) : '—'}
                        </td>
                        <td className="p-2 text-end tabular-nums text-[var(--success)]">
                          {Number(s.settled_amount) > 0 ? formatNumber(s.settled_amount) : '—'}
                        </td>
                      </tr>
                    ))
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </TenantModulePageContainer>
  );
}
