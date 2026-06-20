import Link from 'next/link';
import { LineChart } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { annualScheduleAction } from '@/features/fixedassets/actions';
import { Alert, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'برنامه استهلاک سالانه' };

export default async function SchedulePage({ params }: Props) {
  const { tenantId } = await params;
  const result = await annualScheduleAction(tenantId, 12);

  if (result.status === 'error') {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{result.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const schedules = result.data;

  // مجموع کل ۱۲ ماه آینده
  const totalForecast = schedules.reduce((sum, s) => {
    return sum + s.forecast.reduce((mSum, m) => mSum + Number(m.dep_amount), 0);
  }, 0);

  // جمع استهلاک هر ماه (cross-asset)
  const monthlyTotals = Array.from({ length: 12 }, (_, i) => {
    return schedules.reduce((sum, s) => {
      const month = s.forecast.find((m) => m.month_offset === i + 1);
      return sum + (month ? Number(month.dep_amount) : 0);
    }, 0);
  });

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <h1 className="text-2xl font-bold mt-1 mb-1">برنامه استهلاک ۱۲ ماه آینده</h1>
      <p className="text-sm text-[var(--text-tertiary)] mb-6">
        پیش‌بینی استهلاک ماهانه برای تمام دارایی‌های فعال — به صورت تخمینی
      </p>

      <Card className="mb-5">
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold flex items-center gap-2">
              <LineChart size={15} /> پیش‌بینی کل
            </h2>
            <div className="text-end">
              <p className="text-xs text-[var(--text-tertiary)]">جمع کل استهلاک ۱۲ ماه</p>
              <p className="text-xl font-bold tabular-nums text-[var(--brand-primary)] mt-1">
                {formatNumber(totalForecast)} <span className="text-xs font-normal">ریال</span>
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {schedules.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center text-sm text-[var(--text-tertiary)]">
            دارایی فعالی برای پیش‌بینی وجود ندارد
          </CardContent>
        </Card>
      ) : (
        <>
          {/* جدول جمع ماهانه (cross-asset) */}
          <Card className="mb-5">
            <CardContent className="p-0">
              <div className="p-5 border-b border-[var(--border-secondary)]">
                <h2 className="font-semibold">جمع ماهانه — همه دارایی‌ها</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                    <tr>
                      <th className="text-right font-medium px-3 py-2">ماه</th>
                      <th className="text-end font-medium px-3 py-2">جمع استهلاک ماه</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyTotals.map((amount, i) => (
                      <tr key={i} className="border-t border-[var(--border-secondary)]">
                        <td className="px-3 py-2 text-[var(--text-tertiary)]">ماه {toFa(i + 1)}</td>
                        <td className="px-3 py-2 text-end tabular-nums">{formatNumber(amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* جدول جمعی هر دارایی */}
          <Card>
            <CardContent className="p-0">
              <div className="p-5 border-b border-[var(--border-secondary)]">
                <h2 className="font-semibold">جمع پیش‌بینی هر دارایی</h2>
                <p className="text-xs text-[var(--text-tertiary)] mt-1">{toFa(schedules.length)} دارایی فعال</p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--bg-secondary)] text-[var(--text-tertiary)] text-xs">
                    <tr>
                      <th className="text-right font-medium px-3 py-3">شماره دارایی</th>
                      <th className="text-center font-medium px-3 py-3">ماه‌های باقی</th>
                      <th className="text-end font-medium px-3 py-3">جمع استهلاک ۱۲ ماه</th>
                      <th className="text-end font-medium px-3 py-3">ارزش دفتری پایان سال</th>
                    </tr>
                  </thead>
                  <tbody>
                    {schedules.map((s) => {
                      const totalDep = s.forecast.reduce((sum, m) => sum + Number(m.dep_amount), 0);
                      const lastMonth = s.forecast[s.forecast.length - 1];
                      const endBookValue = lastMonth ? Number(lastMonth.book_value) : 0;
                      return (
                        <tr key={s.asset_id} className="border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                          <td className="px-3 py-2.5 font-mono text-xs tabular-nums">
                            <Link
                              href={`/tenants/${tenantId}/fixed-assets/assets/${s.asset_id}`}
                              className="text-[var(--brand-primary)] hover:underline"
                            >
                              {s.asset_no}
                            </Link>
                          </td>
                          <td className="px-3 py-2.5 text-center tabular-nums">{toFa(s.forecast.length)}</td>
                          <td className="px-3 py-2.5 text-end tabular-nums">{formatNumber(totalDep)}</td>
                          <td className="px-3 py-2.5 text-end tabular-nums font-bold">{formatNumber(endBookValue)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </TenantModulePageContainer>
  );
}
