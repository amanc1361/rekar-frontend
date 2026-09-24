'use client';

import { AlarmClock, Lock } from 'lucide-react';
import { Badge } from '@/components/ui';
import { TICKET_PRIORITY_LABELS, TICKET_STATUS_LABELS, dueLabel } from '../helpers';
import type { Ticket, TicketPriority, TicketStatus } from '../types';

export function TicketStatusBadge({ status }: { status: TicketStatus }) {
  const s = TICKET_STATUS_LABELS[status] ?? { label: status, variant: 'default' as const };
  return <Badge variant={s.variant} size="sm">{s.label}</Badge>;
}

export function TicketPriorityBadge({ priority }: { priority: TicketPriority }) {
  const p = TICKET_PRIORITY_LABELS[priority] ?? { label: priority, variant: 'default' as const };
  return <Badge variant={p.variant} size="sm" dot>{p.label}</Badge>;
}

/**
 * نشانگر SLA — اگر پاسخ اول هنوز داده نشده، سررسید پاسخ اول را نشان
 * می‌دهد؛ وگرنه سررسید حل را. تیکت پایان‌یافته نشانگر ندارد.
 */
export function TicketSLABadge({ ticket }: { ticket: Ticket }) {
  if (ticket.status === 'resolved' || ticket.status === 'closed') return null;

  const due = ticket.first_response_at ? ticket.resolution_due : ticket.first_response_due;
  const info = dueLabel(due);
  if (!info) return null;

  const overdue = ticket.first_response_at ? ticket.is_resolution_overdue : ticket.is_response_overdue;
  const what = ticket.first_response_at ? 'حل' : 'پاسخ';

  return (
    <span
      className="inline-flex items-center gap-1 text-[11px] tabular-nums whitespace-nowrap"
      style={{ color: overdue || info.overdue ? 'var(--danger)' : 'var(--text-tertiary)' }}
      title={`سررسید ${what}`}
    >
      <AlarmClock size={11} />
      {what}: {info.text}
    </span>
  );
}

/** مقصد تیکت — تا معلوم باشد به پشتیبانی ریکار رفته یا داخل شرکت مانده */
export function TicketScopeBadge({ scope }: { scope: Ticket['scope'] }) {
  return scope === 'platform'
    ? <Badge variant="info" size="sm">پشتیبانی ریکار</Badge>
    : <Badge variant="default" size="sm">داخل شرکت</Badge>;
}

export function PrivateBadge() {
  return (
    <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-tertiary)]" title="فقط افراد درگیر می‌بینند">
      <Lock size={11} /> محرمانه
    </span>
  );
}
