import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { Alert } from '@/components/ui';
import { adminGetSupportThreadAction } from '@/features/ticketing/actions';
import { TicketThreadView } from '@/features/ticketing/components/TicketThreadView';

type Props = { params: Promise<{ ticketId: string }> };

export const metadata = { title: 'تیکت پشتیبانی' };

export default async function AdminSupportTicketPage({ params }: Props) {
  const { ticketId } = await params;
  const r = await adminGetSupportThreadAction(ticketId);

  if (r.status === 'error') {
    if (r.message.includes('یافت نشد')) notFound();
    return <Alert variant="danger">{r.message}</Alert>;
  }

  return (
    <div className="space-y-3">
      <Link href="/platform-admin/support" className="inline-flex items-center gap-1 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]">
        <ArrowRight size={14} /> بازگشت به صف پشتیبانی
      </Link>
      <TicketThreadView
        mode="admin"
        thread={r.data}
        perms={{ reply: true, close: true, assign: false, staff: true }}
      />
    </div>
  );
}
