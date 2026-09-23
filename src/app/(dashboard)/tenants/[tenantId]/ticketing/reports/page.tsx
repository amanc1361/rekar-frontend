import { redirect } from 'next/navigation';
import { Inbox, AlarmClock, Timer, Star, CheckCircle2 } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert, Card, CardContent, StatCard } from '@/components/ui';
import { toFa } from '@/lib/utils';
import { ticketAgentStatsAction, ticketStatsAction } from '@/features/ticketing/actions';
import { formatMinutes } from '@/features/ticketing/helpers';
import { loadTicketPerms } from '@/features/ticketing/server';
import { ReportRangeFilter } from './ReportRangeFilter';

type Props = {
  params: Promise<{ tenantId: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
};

export const metadata = { title: 'گزارش عملکرد پشتیبانی' };

export default async function TicketReportsPage({ params, searchParams }: Props) {
  const { tenantId } = await params;
  const { from, to } = await searchParams;

  const perms = await loadTicketPerms(tenantId);
  if (!perms.report) redirect(`/tenants/${tenantId}/ticketing`);

  const [statsR, agentsR] = await Promise.all([
    ticketStatsAction(tenantId, from, to),
    ticketAgentStatsAction(tenantId, from, to),
  ]);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="mt-1 mb-4 flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">گزارش عملکرد پشتیبانی</h1>
        <ReportRangeFilter from={from ?? ''} to={to ?? ''} />
      </div>

      {statsR.status === 'error' ? (
        <Alert variant="danger">{statsR.message}</Alert>
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <StatCard label="کل تیکت‌ها" value={toFa(statsR.data.total)} icon={Inbox}
            description={`${toFa(statsR.data.open)} باز · ${toFa(statsR.data.resolved + statsR.data.closed)} پایان‌یافته`} />
          <StatCard label="میانگین زمان پاسخ اول" value={formatMinutes(statsR.data.avg_first_response_mins)} icon={Timer} />
          <StatCard label="میانگین زمان حل" value={formatMinutes(statsR.data.avg_resolution_mins)} icon={CheckCircle2} />
          <StatCard
            label="رعایت SLA پاسخ اول"
            value={`${toFa(Math.round(statsR.data.sla_compliance_pct))}٪`}
            icon={AlarmClock}
            variant={statsR.data.sla_compliance_pct >= 90 ? 'success' : statsR.data.sla_compliance_pct >= 70 ? 'warning' : 'danger'}
          />
          <StatCard
            label="نقض SLA (باز)"
            value={toFa(statsR.data.overdue_response + statsR.data.overdue_resolution)}
            icon={AlarmClock}
            description={`پاسخ: ${toFa(statsR.data.overdue_response)} · حل: ${toFa(statsR.data.overdue_resolution)}`}
            variant={statsR.data.overdue_response + statsR.data.overdue_resolution > 0 ? 'danger' : 'neutral'}
          />
          <StatCard
            label="رضایت کاربران"
            value={statsR.data.avg_rating > 0 ? `${toFa(statsR.data.avg_rating.toFixed(1))} از ۵` : '—'}
            icon={Star}
            description={statsR.data.unassigned > 0 ? `${toFa(statsR.data.unassigned)} تیکت بدون کارشناس` : undefined}
          />
        </div>
      )}

      <section className="mt-6">
        <h2 className="mb-2 text-sm font-semibold text-[var(--text-primary)]">عملکرد کارشناسان</h2>
        {agentsR.status === 'error' ? (
          <Alert variant="danger">{agentsR.message}</Alert>
        ) : agentsR.data.length === 0 ? (
          <Alert variant="info">هنوز تیکتی به کارشناسی تخصیص نیافته است.</Alert>
        ) : (
          <Card>
            <CardContent className="overflow-x-auto p-0">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="px-3 py-2 text-start font-medium">کارشناس</th>
                    <th className="px-3 py-2 text-end font-medium">تخصیص‌یافته</th>
                    <th className="px-3 py-2 text-end font-medium">حل‌شده</th>
                    <th className="px-3 py-2 text-end font-medium">نرخ حل</th>
                    <th className="px-3 py-2 text-end font-medium">میانگین پاسخ اول</th>
                    <th className="px-3 py-2 text-end font-medium">میانگین حل</th>
                    <th className="px-3 py-2 text-end font-medium">رضایت</th>
                  </tr>
                </thead>
                <tbody>
                  {agentsR.data.map((a) => (
                    <tr key={a.user_id} className="border-t border-[var(--border-primary)]">
                      <td className="px-3 py-2 font-medium text-[var(--text-primary)]">{a.user_name || '—'}</td>
                      <td className="px-3 py-2 text-end tabular-nums">{toFa(a.assigned)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">{toFa(a.resolved)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        {a.assigned > 0 ? `${toFa(Math.round((a.resolved / a.assigned) * 100))}٪` : '—'}
                      </td>
                      <td className="px-3 py-2 text-end">{formatMinutes(a.avg_first_response_mins)}</td>
                      <td className="px-3 py-2 text-end">{formatMinutes(a.avg_resolution_mins)}</td>
                      <td className="px-3 py-2 text-end tabular-nums">
                        {a.avg_rating > 0 ? toFa(a.avg_rating.toFixed(1)) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        )}
      </section>
    </TenantModulePageContainer>
  );
}
