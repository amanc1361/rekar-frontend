import Link from 'next/link';
import { Inbox, PlusCircle, BarChart3, Settings2, AlarmClock, UserX, CheckCircle2, LifeBuoy } from 'lucide-react';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { ModuleLocked } from '@/components/layout/ModuleLocked';
import { Alert, Card, CardContent, StatCard } from '@/components/ui';
import { toFa } from '@/lib/utils';
import { listTicketsAction, ticketStatsAction } from '@/features/ticketing/actions';
import { isTicketModuleEnabled, loadTicketPerms } from '@/features/ticketing/server';
import { formatMinutes } from '@/features/ticketing/helpers';
import { TicketStatusBadge, TicketSLABadge } from '@/features/ticketing/components/TicketBadges';

type Props = { params: Promise<{ tenantId: string }> };

export const metadata = { title: 'پشتیبانی و تیکت' };

export default async function TicketingHubPage({ params }: Props) {
  const { tenantId } = await params;

  if (!(await isTicketModuleEnabled(tenantId))) {
    return (
      <ModuleLocked
        tenantId={tenantId}
        moduleName="پشتیبانی و تیکت"
        highlights={['ثبت و پیگیری تیکت', 'ارجاع بین کارشناسان و واحدها', 'SLA و گزارش زمان پاسخ']}
      />
    );
  }

  const perms = await loadTicketPerms(tenantId);
  if (!perms.read) {
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="warning">برای دیدن تیکت‌ها مجوز «مشاهده تیکت‌ها» لازم است.</Alert>
      </TenantModulePageContainer>
    );
  }

  const [statsR, mineR] = await Promise.all([
    perms.report ? ticketStatsAction(tenantId) : Promise.resolve(null),
    listTicketsAction(tenantId, { mine: true, status: 'new,open,pending_requester,answered', per_page: 5 }),
  ]);
  const stats = statsR?.status === 'success' ? statsR.data : null;
  const mine = mineR.status === 'success' ? mineR.data.data : [];

  const base = `/tenants/${tenantId}/ticketing`;
  const links = [
    { href: `${base}/tickets`, icon: Inbox, title: 'تیکت‌ها', description: 'همه‌ی تیکت‌ها با فیلتر وضعیت، اولویت و SLA', show: true },
    { href: `${base}/tickets/new`, icon: PlusCircle, title: 'تیکت جدید', description: 'درخواست، شکایت یا پیام به همکار — یا تماس با پشتیبانی ریکار', show: perms.create },
    { href: `${base}/reports`, icon: BarChart3, title: 'گزارش عملکرد', description: 'زمان پاسخ، رعایت SLA و عملکرد کارشناسان', show: perms.report },
    { href: `${base}/settings`, icon: Settings2, title: 'تنظیمات', description: 'واحدها، دسته‌بندی‌ها و سیاست‌های SLA', show: perms.settingsRead },
  ].filter((l) => l.show);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} />
      <div className="mt-1 mb-5 flex items-center gap-2">
        <LifeBuoy size={22} className="text-[var(--color-brand-600)]" />
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">پشتیبانی و تیکت</h1>
      </div>

      {stats && (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="تیکت باز" value={toFa(stats.open)} icon={Inbox} variant="info" />
          <StatCard label="بدون کارشناس" value={toFa(stats.unassigned)} icon={UserX} variant={stats.unassigned > 0 ? 'warning' : 'neutral'} />
          <StatCard
            label="نقض SLA"
            value={toFa(stats.overdue_response + stats.overdue_resolution)}
            icon={AlarmClock}
            variant={stats.overdue_response + stats.overdue_resolution > 0 ? 'danger' : 'success'}
          />
          <StatCard
            label="میانگین پاسخ اول"
            value={formatMinutes(stats.avg_first_response_mins)}
            icon={CheckCircle2}
            description={stats.sla_compliance_pct > 0 ? `رعایت SLA: ${toFa(Math.round(stats.sla_compliance_pct))}٪` : undefined}
          />
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {links.map(({ href, icon: Icon, title, description }) => (
          <Link key={href} href={href}>
            <Card variant="interactive" className="h-full">
              <CardContent className="p-4">
                <Icon size={20} className="mb-2 text-[var(--color-brand-600)]" />
                <p className="font-semibold text-[var(--text-primary)]">{title}</p>
                <p className="mt-1 text-xs leading-5 text-[var(--text-tertiary)]">{description}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {mine.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 text-sm font-semibold text-[var(--text-primary)]">ارجاع‌شده به من</h2>
          <Card>
            <ul className="divide-y divide-[var(--border-primary)]">
              {mine.map((t) => (
                <li key={t.id}>
                  <Link href={`${base}/tickets/${t.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-[var(--interactive-hover)]">
                    <span className="font-mono text-xs text-[var(--text-tertiary)]">#{toFa(t.ticket_number)}</span>
                    <span className="min-w-0 flex-1 truncate text-sm text-[var(--text-primary)]">{t.subject}</span>
                    <TicketSLABadge ticket={t} />
                    <TicketStatusBadge status={t.status} />
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </section>
      )}
    </TenantModulePageContainer>
  );
}
