'use client';

import Link from 'next/link';
import { useCallback, useState, useTransition } from 'react';
import { Eye, MessageSquare } from 'lucide-react';
import { Alert, Badge, Button } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import type { ListParams } from '@/lib/list/params';
import { formatDate } from '@/lib/utils/format';
import { listChequesAction, sendRemindersAction } from '../core/actions';
import { CHEQUE_STATUS_LABEL, type Cheque, type ChequeDirection } from '../core/types';
import { Dialog, money } from '../core/ui';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function presetFilter(p: string): Record<string, string> {
  const t = new Date();
  const today = iso(t);
  const plus = (n: number) => iso(new Date(t.getFullYear(), t.getMonth(), t.getDate() + n));
  switch (p) {
    case 'today': return { 'f.due_date.min': today, 'f.due_date.max': today };
    case 'overdue': return { 'f.due_date.max': plus(-1) };
    case 'week': return { 'f.due_date.min': today, 'f.due_date.max': plus(6) };
    case 'future': return { 'f.due_date.min': plus(1) };
  }
  return {};
}
const PRESETS = [{ key: '', label: 'همه' }, { key: 'today', label: 'سررسید امروز' }, { key: 'overdue', label: 'سررسید گذشته' }, { key: 'week', label: 'سررسید این هفته' }, { key: 'future', label: 'سررسید آینده' }];
const OPEN = { received: 'on_hand,deposited', issued: 'issued' };

type ReminderResult = { cheque_id: string; cheque_number: string; recipient: string; status: 'sent' | 'failed' | 'skipped'; message: string };

export function ChequesList({ tenantId, direction, canMessage }: { tenantId: string; direction: ChequeDirection; canMessage: boolean }) {
  const [preset, setPreset] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [results, setResults] = useState<ReminderResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const fetchPage = useCallback((p: ListParams) => listChequesAction(direction, tenantId, p), [direction, tenantId]);
  const extra = { ...presetFilter(preset), ...(openOnly ? { 'f.status.in': OPEN[direction] } : {}) };
  const href = (c: Cheque) => `/tenants/${tenantId}/treasury/cheques/${direction}/${c.id}`;
  const canRemind = (c: Cheque) => direction === 'received' && (c.status === 'on_hand' || c.status === 'deposited');
  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const statusOpts = Object.entries(CHEQUE_STATUS_LABEL)
    .filter(([k]) => (direction === 'received' ? ['on_hand', 'deposited', 'collected', 'bounced', 'spent', 'cancelled'] : ['issued', 'cleared', 'bounced', 'cancelled']).includes(k))
    .map(([value, label]) => ({ value, label }));
  const columns: ServerColumn<Cheque>[] = [
    ...(canMessage && direction === 'received' ? [{ key: 'select', header: '', sortable: false, filterable: false,
      render: (c: Cheque) => canRemind(c) ? <input type="checkbox" aria-label={`انتخاب چک ${c.cheque_number}`} checked={selected.has(c.id)} onChange={() => toggle(c.id)} /> : null } as ServerColumn<Cheque>] : []),
    { key: 'cheque_number', header: 'شماره چک', kind: 'text', render: (c) => <Link href={href(c)} className="font-medium hover:underline">{c.cheque_number}</Link>, value: (c) => c.cheque_number },
    { key: 'party_name', header: direction === 'received' ? 'دریافت از' : 'گیرنده', kind: 'text', value: (c) => c.party_name },
    ...(direction === 'received' ? [{ key: 'drawer', header: 'صادرکننده', sortable: false, filterable: false, value: (c: Cheque) => c.drawer_name } as ServerColumn<Cheque>] : []),
    { key: 'bank_name', header: 'بانک', kind: 'text', value: (c) => c.bank_name || c.account_title },
    { key: 'amount', header: 'مبلغ', kind: 'number', align: 'end', render: (c) => money(c.amount), value: (c) => Number(c.amount) },
    { key: 'due_date', header: 'سررسید', kind: 'date', render: (c) => formatDate(c.due_date), value: (c) => formatDate(c.due_date) },
    { key: 'status', header: 'وضعیت', kind: 'enum', options: statusOpts, render: (c) => <Badge variant={c.status === 'bounced' || c.status === 'cancelled' ? 'danger' : c.status === 'collected' || c.status === 'cleared' ? 'success' : 'default'}>{CHEQUE_STATUS_LABEL[c.status]}</Badge>,
      value: (c) => CHEQUE_STATUS_LABEL[c.status] },
    { key: 'view', header: '', sortable: false, filterable: false, render: (c) => <Link href={href(c)} aria-label="مشاهده" className="inline-flex rounded p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]"><Eye size={15} /></Link> },
  ];
  const send = () => start(async () => {
    setError(null);
    const r = await sendRemindersAction(tenantId, [...selected]);
    if (r.status === 'error') return setError(r.message);
    setResults(r.data);
    setSelected(new Set());
  });
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {PRESETS.map((p) => (
          <Button key={p.key} size="sm" variant={preset === p.key ? 'primary' : 'outline'} onClick={() => setPreset(p.key)}>{p.label}</Button>
        ))}
        <label className="ms-2 flex items-center gap-1.5 text-sm"><input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} /> فقط چک‌های در جریان</label>
        {canMessage && direction === 'received' && (
          <Button size="sm" variant="primary" className="ms-auto" iconStart={<MessageSquare size={14} />} disabled={selected.size === 0} loading={pending} onClick={send}>
            پیامک یادآوری سررسید ({selected.size.toLocaleString('fa-IR')})
          </Button>
        )}
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      <ServerDataTable key={direction} columns={columns} fetchPage={fetchPage} rowKey={(c) => c.id} defaultSort="due_date" defaultDir="asc" extra={extra}
        title={direction === 'received' ? 'چک‌های دریافتی' : 'چک‌های صادره'} emptyText="چکی یافت نشد." />
      {results && (
        <Dialog title="نتیجه‌ی ارسال پیامک" onClose={() => setResults(null)}>
          <ul className="space-y-1.5">
            {results.map((r) => (
              <li key={r.cheque_id} className="flex justify-between gap-3">
                <span>چک {r.cheque_number} {r.recipient && <span dir="ltr" className="text-[var(--text-tertiary)]">({r.recipient})</span>}</span>
                <span className={r.status === 'sent' ? 'text-[var(--success)]' : r.status === 'failed' ? 'text-[var(--danger)]' : 'text-[var(--text-tertiary)]'}>{r.message}</span>
              </li>
            ))}
          </ul>
        </Dialog>
      )}
    </div>
  );
}
