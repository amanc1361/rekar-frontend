'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { MessageSquare } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import type { ListParams } from '@/lib/list/params';
import { formatDate } from '@/lib/utils/format';
import { chequeSummaryAction, sendRemindersAction, tabularReportAction } from '../core/actions';
import { CHEQUE_STATUS_LABEL, METHOD_LABEL, METHODS, type Method, type TabularRow } from '../core/types';
import { AccountSelect, Dialog, money, PartyPicker } from '../core/ui';
import { methodsText, REPORTS, type RCol } from './defs';

const DOC_STATUS: Record<string, string> = { posted: 'ثبت‌شده', cancelled: 'ابطال‌شده' };
const DIR: Record<string, string> = { received: 'دریافتی', issued: 'صادره' };
const KIND: Record<string, string> = { bank: 'حساب بانکی', cash: 'صندوق', petty: 'تنخواه' };
const PRESETS = [{ v: '', l: 'همه' }, { v: 'today', l: 'امروز' }, { v: 'overdue', l: 'گذشته' }, { v: 'week', l: 'این هفته' }, { v: 'month', l: 'ماه جاری' }, { v: 'future', l: 'آینده' }];

function text(c: RCol, row: TabularRow): string {
  const v = row[c.key];
  if (v === null || v === undefined || v === '') return '';
  if (c.date) return formatDate(String(v));
  if (c.money) return money(String(v));
  if (c.format === 'status') return CHEQUE_STATUS_LABEL[String(v)] ?? DOC_STATUS[String(v)] ?? String(v);
  if (c.format === 'methods') return methodsText(String(v));
  if (c.format === 'direction') return DIR[String(v)] ?? String(v);
  if (c.key === 'source_kind' || c.key === 'dest_kind') return KIND[String(v)] ?? String(v);
  if (typeof v === 'number') return v.toLocaleString('fa-IR');
  return String(v);
}

/** reportKey (رشته) از صفحه‌ی سرور؛ تعریف (شامل تابع‌های پیوند) در خود کامپوننت کلاینت خوانده می‌شود */
export function TabularReport({ tenantId, reportKey, canMessage }: { tenantId: string; reportKey: string; canMessage: boolean }) {
  const def = REPORTS.find((r) => r.key === reportKey)!;
  const [f, setF] = useState({ party: '', account: '', source: '', dest: '', method: '', direction: '', preset: '', bank: '' });
  const [totals, setTotals] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<{ direction: string; status: string; count: number; amount: string }[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [results, setResults] = useState<{ cheque_id: string; cheque_number: string; status: string; message: string }[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  useEffect(() => { if (def.key === 'cheques-status') chequeSummaryAction(tenantId).then((r) => r.status === 'success' && setSummary(r.data)); }, [def.key, tenantId]);

  const fetchPage = useCallback(async (p: ListParams) => {
    const r = await tabularReportAction(tenantId, def.key, p);
    if ('items' in r && !p.export) setTotals(r.totals);
    return r;
  }, [tenantId, def.key]);
  const extra: Record<string, string> = {};
  if (f.party) extra.party_id = f.party;
  if (f.account) extra.account_id = f.account;
  if (f.source) extra.source_account_id = f.source;
  if (f.dest) extra.dest_account_id = f.dest;
  if (f.method) extra.method = f.method;
  if (f.direction) extra.direction = f.direction;
  if (f.preset) extra.preset = f.preset;
  if (f.bank.trim()) extra.bank = f.bank.trim();

  const remindable = (r: TabularRow) => def.key === 'cheques-due' && r.direction === 'received';
  const columns: ServerColumn<TabularRow>[] = [
    ...(canMessage && def.key === 'cheques-due' ? [{ key: 'select', header: '', sortable: false, filterable: false,
      render: (r: TabularRow) => remindable(r) ? <input type="checkbox" aria-label="انتخاب چک" checked={selected.has(String(r.id))}
        onChange={() => setSelected((s) => { const n = new Set(s); const id = String(r.id); if (n.has(id)) n.delete(id); else n.add(id); return n; })} /> : null } as ServerColumn<TabularRow>] : []),
    ...def.cols.map((c): ServerColumn<TabularRow> => ({
      key: c.key, header: c.header, kind: c.kind, options: c.options, align: c.money ? 'end' : undefined,
      sortable: c.sortable ?? !!c.kind, filterable: c.filterable ?? !!c.kind,
      value: (r) => (c.money ? Number(r[c.key] ?? 0) : text(c, r)),
      render: (r) => {
        const t = text(c, r);
        if (c.link && r[c.link.idKey]) return <Link className="font-medium hover:underline" href={`/tenants/${tenantId}/treasury/${c.link.path(r)}`}>{t}</Link>;
        if (c.format === 'status') return <Badge variant={['bounced', 'cancelled'].includes(String(r[c.key])) ? 'danger' : ['collected', 'cleared'].includes(String(r[c.key])) ? 'success' : 'default'}>{t}</Badge>;
        if (c.key === 'days') { const d = Number(r.days); return <span className={d < 0 ? 'text-[var(--danger)]' : ''}>{d < 0 ? `${(-d).toLocaleString('fa-IR')} روز گذشته` : d === 0 ? 'امروز' : `${d.toLocaleString('fa-IR')} روز`}</span>; }
        return t;
      },
    })),
  ];
  const send = () => start(async () => {
    setError(null);
    const r = await sendRemindersAction(tenantId, [...selected]);
    if (r.status === 'error') return setError(r.message);
    setResults(r.data);
    setSelected(new Set());
  });
  const has = (x: string) => def.filters.includes(x as never);
  const methodKind = has('method_receipt') ? 'receipt' : has('method_payment') ? 'payment' : null;
  return (
    <div className="space-y-3">
      {summary.length > 0 && (
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {summary.map((s) => (
            <div key={s.direction + s.status} className="rounded-lg border border-[var(--border-primary)] p-3 text-sm">
              <div className="text-xs text-[var(--text-tertiary)]">{DIR[s.direction]} — {CHEQUE_STATUS_LABEL[s.status]}</div>
              <div className="mt-1 font-semibold">{s.count.toLocaleString('fa-IR')} چک — {money(s.amount)}</div>
            </div>
          ))}
        </div>
      )}
      {def.filters.length > 0 && (
        <div className="grid gap-3 rounded-lg border border-[var(--border-primary)] p-3 md:grid-cols-4">
          {has('preset') && (
            <FormField label="سررسید" htmlFor="rf_preset">
              <select id="rf_preset" value={f.preset} onChange={(e) => setF({ ...f, preset: e.target.value })} className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm">
                {PRESETS.map((p) => <option key={p.v} value={p.v}>{p.l}</option>)}
              </select>
            </FormField>
          )}
          {has('direction') && (
            <FormField label="نوع چک" htmlFor="rf_dir">
              <select id="rf_dir" value={f.direction} onChange={(e) => setF({ ...f, direction: e.target.value })} className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm">
                <option value="">دریافتی و صادره</option><option value="received">دریافتی</option><option value="issued">صادره</option>
              </select>
            </FormField>
          )}
          {has('party') && <FormField label="طرف حساب" htmlFor="rf_party"><PartyPicker id="rf_party" tenantId={tenantId} value={f.party || null} onChange={(p) => setF({ ...f, party: p?.id ?? '' })} /></FormField>}
          {has('account') && <FormField label="حساب نقدی" htmlFor="rf_acc"><AccountSelect id="rf_acc" tenantId={tenantId} kinds={['bank', 'cash', 'petty']} value={f.account || null} onChange={(id) => setF({ ...f, account: id ?? '' })} /></FormField>}
          {has('source_account') && <FormField label="حساب مبدأ" htmlFor="rf_src"><AccountSelect id="rf_src" tenantId={tenantId} kinds={['bank', 'cash', 'petty']} value={f.source || null} onChange={(id) => setF({ ...f, source: id ?? '' })} /></FormField>}
          {has('dest_account') && <FormField label="حساب مقصد" htmlFor="rf_dst"><AccountSelect id="rf_dst" tenantId={tenantId} kinds={['bank', 'cash', 'petty']} value={f.dest || null} onChange={(id) => setF({ ...f, dest: id ?? '' })} /></FormField>}
          {methodKind && (
            <FormField label="روش" htmlFor="rf_method">
              <select id="rf_method" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })} className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm">
                <option value="">همه</option>
                {(Object.keys(METHODS[methodKind]) as Method[]).map((m) => <option key={m} value={m}>{METHOD_LABEL[m]}</option>)}
              </select>
            </FormField>
          )}
          {has('bank') && <FormField label="بانک" htmlFor="rf_bank"><Input id="rf_bank" value={f.bank} onChange={(e) => setF({ ...f, bank: e.target.value })} /></FormField>}
        </div>
      )}
      {canMessage && def.key === 'cheques-due' && (
        <div className="flex justify-end">
          <Button size="sm" variant="primary" iconStart={<MessageSquare size={14} />} disabled={!selected.size} loading={pending} onClick={send}>
            پیامک یادآوری به صادرکنندگان ({selected.size.toLocaleString('fa-IR')})
          </Button>
        </div>
      )}
      {error && <Alert variant="danger">{error}</Alert>}
      <ServerDataTable columns={columns.map((c) => (def.totals.some((t) => t.key === c.key) ? { ...c, printCarry: 'sum' as const } : c))} fetchPage={fetchPage} rowKey={(r) => String(r.id ?? r.voucher_id ?? JSON.stringify(r))} defaultSort={def.defaultSort} defaultDir={def.dir ?? 'desc'}
        extra={extra} title={def.title} emptyText="موردی مطابق فیلتر نیست."
        footer={<div className="flex flex-wrap gap-6 text-sm">{def.totals.map((t) => <span key={t.key}>{t.label}: <b>{t.key.endsWith('count') ? Number(totals[t.key] ?? 0).toLocaleString('fa-IR') : money(totals[t.key] ?? 0)}</b></span>)}</div>} />
      {results && (
        <Dialog title="نتیجه‌ی ارسال پیامک" onClose={() => setResults(null)}>
          <ul className="space-y-1.5">{results.map((r) => <li key={r.cheque_id} className="flex justify-between gap-3"><span>چک {r.cheque_number}</span>
            <span className={r.status === 'sent' ? 'text-[var(--success)]' : r.status === 'failed' ? 'text-[var(--danger)]' : 'text-[var(--text-tertiary)]'}>{r.message}</span></li>)}</ul>
        </Dialog>
      )}
    </div>
  );
}
