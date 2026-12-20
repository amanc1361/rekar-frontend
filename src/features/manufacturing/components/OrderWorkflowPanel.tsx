'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Input } from '@/components/ui';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';
import { orderHistoryAction, orderWorkflowAction } from '../actions';
import type { OrderHistoryEvent, OrderWorkflowAction } from '../api';
import type { ProductionOrder } from '../types';
import { formatDate } from '@/lib/utils';

const labels: Record<string, string> = {
  draft: 'پیش‌نویس', approved: 'تأییدشده', released: 'آزادشده', in_progress: 'در حال تولید',
  on_hold: 'متوقف', completed: 'تکمیل عملیاتی', closed: 'بسته‌شده', cancelled: 'لغوشده',
};
const actions: { action: OrderWorkflowAction; states: string[]; permission: string; label: string; reason?: boolean }[] = [
  { action: 'approve', states: ['draft'], permission: 'prd:order:approve', label: 'تأیید دستور' },
  { action: 'release', states: ['approved'], permission: 'prd:order:release', label: 'آزادسازی' },
  { action: 'start', states: ['released'], permission: 'prd:order:release', label: 'شروع تولید' },
  { action: 'hold', states: ['in_progress'], permission: 'prd:order:hold', label: 'توقف', reason: true },
  { action: 'resume', states: ['on_hold'], permission: 'prd:order:hold', label: 'ادامه تولید' },
  { action: 'complete', states: ['in_progress'], permission: 'prd:order:complete', label: 'تکمیل عملیاتی' },
  { action: 'reopen', states: ['completed'], permission: 'prd:order:correct', label: 'بازگشایی برای اصلاح', reason: true },
  { action: 'close', states: ['completed'], permission: 'prd:order:close', label: 'بستن و نهایی‌سازی بها' },
  { action: 'cancel', states: ['draft', 'approved', 'released', 'in_progress', 'on_hold'], permission: 'prd:order:cancel', label: 'لغو', reason: true },
];

export function OrderWorkflowPanel({ tenantId, order }: { tenantId: string; order: ProductionOrder }) {
  const { can } = usePermissions();
  const router = useRouter();
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<OrderHistoryEvent[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [pending, transition] = useTransition();
  const available = actions.filter((a) => a.states.includes(order.status) && can(a.permission) && (a.action !== 'close' || can('prd:cost:read')));
  useEffect(() => {
    if (!showHistory) return;
    let active = true;
    orderHistoryAction(tenantId, order.id).then((r) => {
      if (!active) return;
      if (r.status === 'success') setHistory(r.data);
      else setError(r.message);
    });
    return () => { active = false; };
  }, [showHistory, tenantId, order.id, order.status]);

  function run(action: typeof actions[number]) {
    if (action.reason && !reason.trim()) { setError('دلیل توقف، لغو یا اصلاح را وارد کنید'); return; }
    setError(null);
    transition(async () => {
      const result = await orderWorkflowAction(tenantId, order.id, action.action, reason.trim());
      if (result.status === 'error') setError(result.message);
      else { setReason(''); router.refresh(); }
    });
  }
  return (
    <div className="w-full sm:max-w-md space-y-2">
      <div className="flex flex-wrap gap-2">
        {available.map((a) => <Button key={a.action} size="sm" variant="outline" loading={pending} onClick={() => run(a)}>{a.label}</Button>)}
        <Button size="sm" variant="ghost" onClick={() => setShowHistory((v) => !v)}>تاریخچه</Button>
      </div>
      {available.some((a) => a.reason) && <Input aria-label="دلیل تغییر وضعیت" placeholder="دلیل توقف، لغو یا اصلاح" value={reason} onChange={(e) => setReason(e.target.value)} />}
      {error && <Alert variant="danger">{error}</Alert>}
      {order.bom_frozen && <p className="text-xs text-[var(--text-tertiary)]">نسخه فرمول این دستور تثبیت شده است.{order.snapshot_origin === 'legacy_current' ? ' برای دستور قدیمی، نسخه موجود در اولین تثبیت پس از ارتقا ثبت شده است.' : ''}</p>}
      {order.status === 'completed' && <p className="text-xs text-[var(--text-tertiary)]">عملیات تکمیل است؛ بستن دستور پس از کنترل اسناد و مانده هزینه انجام می‌شود.</p>}
      {showHistory && <ol className="space-y-2 text-xs p-3 rounded-lg bg-[var(--bg-secondary)]">
        {history.length === 0 && <li>تغییر وضعیت ثبت‌شده‌ای وجود ندارد.</li>}
        {history.map((e) => <li key={e.id}>{formatDate(e.created_at)} · {labels[e.from_status] ?? e.from_status} ← {labels[e.to_status] ?? e.to_status}{e.reason ? ` · ${e.reason}` : ''}</li>)}
      </ol>}
    </div>
  );
}
