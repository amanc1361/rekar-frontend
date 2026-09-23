import { notFound } from 'next/navigation';
import { RouteBreadcrumbs, TenantModulePageContainer } from '@/components/layout';
import { Alert } from '@/components/ui';
import { requireUser } from '@/lib/auth/session';
import { toFa } from '@/lib/utils';
import { getThreadAction, listDepartmentsAction } from '@/features/ticketing/actions';
import { TicketThreadView } from '@/features/ticketing/components/TicketThreadView';
import { loadMemberOptions, loadTicketPerms } from '@/features/ticketing/server';

type Props = { params: Promise<{ tenantId: string; ticketId: string }> };

export const metadata = { title: 'جزئیات تیکت' };

export default async function TicketDetailPage({ params }: Props) {
  const { tenantId, ticketId } = await params;

  const [threadR, user, perms] = await Promise.all([
    getThreadAction(tenantId, ticketId),
    requireUser(),
    loadTicketPerms(tenantId),
  ]);

  if (threadR.status === 'error') {
    if (threadR.message.includes('یافت نشد')) notFound();
    return (
      <TenantModulePageContainer>
        <RouteBreadcrumbs tenantId={tenantId} />
        <Alert variant="danger">{threadR.message}</Alert>
      </TenantModulePageContainer>
    );
  }

  const thread = threadR.data;
  const t = thread.ticket;
  const isPlatform = t.scope === 'platform';

  // ارجاع و فهرست همکاران فقط برای تیکت داخلی معنا دارد
  const [members, deptsR] = await Promise.all([
    !isPlatform && perms.assign ? loadMemberOptions(tenantId) : Promise.resolve([]),
    !isPlatform && perms.assign ? listDepartmentsAction(tenantId) : Promise.resolve(null),
  ]);

  // کارشناس = مدیر تیکت‌ها یا کارشناس مسئول. در تیکت پشتیبانی سامانه، کاربران
  // شرکت همیشه درخواست‌دهنده‌اند (یادداشت داخلی ندارند) — آینه‌ی isStaffFor در بک‌اند.
  const staff = !isPlatform && (perms.manage || t.assignee_id === user.id);

  return (
    <TenantModulePageContainer>
      <RouteBreadcrumbs tenantId={tenantId} labels={{ [ticketId]: `تیکت #${toFa(t.ticket_number)}` }} />
      <div className="mt-2">
        <TicketThreadView
          mode="tenant"
          tenantId={tenantId}
          thread={thread}
          currentUserId={user.id}
          perms={{
            reply: perms.reply,
            // ثبت‌کننده همیشه می‌تواند تیکت خودش را ببندد یا بازگشایی کند
            close: perms.close || t.requester_id === user.id,
            assign: !isPlatform && perms.assign,
            staff,
          }}
          members={members}
          departments={deptsR && deptsR.status === 'success' ? deptsR.data : []}
        />
      </div>
    </TenantModulePageContainer>
  );
}
