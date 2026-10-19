'use client';

import { useCallback, useState, useTransition } from 'react';
import { Eye, RefreshCw, RotateCcw, Search, Send } from 'lucide-react';
import { Alert, Badge, Button, Input } from '@/components/ui';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import type { ListParams } from '@/lib/list/params';
import { formatDate } from '@/lib/utils/format';
import { getSubmissionAction, inquireSubmissionsAction, itemCodesAction, listSubmissionsAction, sendSubmissionsAction, setItemCodeAction, setUnitCodeAction, unitCodesAction } from './actions';
import type { BatchResult, Submission, SubmissionStatus } from './types';
import { SOURCE_LABEL, STATUS_LABEL } from './types';

const money = (v: string) => Number(v).toLocaleString('fa-IR');
const VARIANT: Record<SubmissionStatus, 'success' | 'warning' | 'danger' | 'default'> = {
  ready: 'default', sending: 'warning', submitted: 'success', accepted: 'success', rejected: 'danger', send_error: 'danger', withdrawn: 'default',
};
const OUTCOME: Record<BatchResult['outcome'], string> = { sent: 'ارسال شد', invalid: 'نامعتبر', failed: 'خطا', skipped: 'رد شد', inquired: 'استعلام شد' };

/**
 * صف سامانه مودیان: انتخاب ردیف‌ها و «ارسال موارد انتخاب‌شده» (فقط همان‌ها)، نتیجه‌ی هر سند،
 * استعلام وضعیت، تلاش مجدد خطادارها، جزئیات با شناسه‌ی مالیاتی اقلام و گزارش تلاش‌ها.
 */
export function MoadianQueue({ tenantId }: { tenantId: string }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pageItems, setPageItems] = useState<Submission[]>([]);
  const [results, setResults] = useState<BatchResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [detail, setDetail] = useState<Submission | null>(null);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [unitCodes, setUnitCodes] = useState<Record<string, string>>({});
  const [pending, start] = useTransition();
  const fetchPage = useCallback((p: ListParams) => listSubmissionsAction(tenantId, p), [tenantId]);

  const toggle = (id: string) => setSelected((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allOnPage = pageItems.length > 0 && pageItems.every((i) => selected.has(i.id));
  const togglePage = () => setSelected((s) => {
    const n = new Set(s);
    pageItems.forEach((i) => (allOnPage ? n.delete(i.id) : n.add(i.id)));
    return n;
  });

  const run = (fn: (ids: string[]) => Promise<{ status: 'success'; data: BatchResult[] } | { status: 'error'; message: string }>, ids: string[]) => start(async () => {
    if (!ids.length) return setError('صورتحسابی انتخاب نشده است');
    setError(null);
    const r = await fn(ids);
    if (r.status === 'error') return setError(r.message);
    setResults(r.data);
    setSelected(new Set());
    setRefresh((n) => n + 1);
  });
  const retryErrors = () => run((ids) => sendSubmissionsAction(tenantId, ids), pageItems.filter((i) => i.status === 'send_error' || i.status === 'rejected').map((i) => i.id));

  const openDetail = (id: string) => start(async () => {
    const [d, c, u] = await Promise.all([getSubmissionAction(tenantId, id), itemCodesAction(tenantId), unitCodesAction(tenantId)]);
    if (d.status === 'error') return setError(d.message);
    setDetail(d.data);
    setCodes(c.status === 'success' ? c.data : {});
    setUnitCodes(u.status === 'success' ? u.data : {});
  });
  const saveUnitCode = (unit: string, code: string) => start(async () => {
    const r = await setUnitCodeAction(tenantId, unit, code);
    if (r.status === 'error') return setError(r.message);
    setUnitCodes((c) => ({ ...c, [unit]: code }));
  });
  const saveCode = (lineType: string, itemId: string, code: string) => start(async () => {
    const r = await setItemCodeAction(tenantId, lineType, itemId, code);
    if (r.status === 'error') return setError(r.message);
    setCodes((c) => ({ ...c, [`${lineType}:${itemId}`]: code }));
  });

  const columns: ServerColumn<Submission>[] = [
    { key: 'select', header: '', sortable: false, filterable: false, width: '2.5rem', value: () => '',
      render: (s) => <input type="checkbox" aria-label={`انتخاب ${s.source_number}`} checked={selected.has(s.id)} onChange={() => toggle(s.id)} /> },
    { key: 'source_date', header: 'تاریخ', kind: 'date', width: '7rem', render: (s) => formatDate(s.source_date), value: (s) => formatDate(s.source_date) },
    { key: 'source_type', header: 'نوع سند', kind: 'enum', width: '7rem', options: Object.entries(SOURCE_LABEL).map(([value, label]) => ({ value, label })),
      render: (s) => SOURCE_LABEL[s.source_type] ?? s.source_type, value: (s) => SOURCE_LABEL[s.source_type] ?? s.source_type },
    { key: 'source_number', header: 'شماره فاکتور', width: '7rem', render: (s) => <span className="tabular-nums">{s.source_number}</span> },
    { key: 'party_name', header: 'طرف حساب', width: '13rem' },
    { key: 'total_amount', header: 'مبلغ', kind: 'number', align: 'end', width: '9rem', render: (s) => <span className="tabular-nums">{money(s.total_amount)}</span> },
    { key: 'tax_amount', header: 'مالیات', kind: 'number', align: 'end', width: '8rem', render: (s) => <span className="tabular-nums">{money(s.tax_amount)}</span> },
    { key: 'status', header: 'وضعیت', kind: 'enum', width: '8rem', options: Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label })),
      render: (s) => <Badge variant={VARIANT[s.status]} size="sm" title={s.last_response_message || undefined}>{STATUS_LABEL[s.status]}</Badge>,
      value: (s) => STATUS_LABEL[s.status] },
    { key: 'actions', header: '', sortable: false, filterable: false, width: '3rem', value: () => '',
      render: (s) => <button type="button" title="مشاهده جزئیات" aria-label="مشاهده جزئیات" onClick={() => openDetail(s.id)}
        className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"><Eye size={14} /></button> },
  ];

  return (
    <div className="space-y-3">
      {error && <Alert variant="danger">{error}</Alert>}
      {results && (
        <Alert variant="info">
          <div className="space-y-1 text-sm">
            <div className="font-medium">نتیجه: {results.filter((r) => r.outcome === 'sent' || r.outcome === 'inquired').length.toLocaleString('fa-IR')} موفق از {results.length.toLocaleString('fa-IR')}</div>
            {results.map((r) => (
              <div key={r.id}>صورتحساب {r.number || '—'}: <b>{OUTCOME[r.outcome]}</b>{r.messages?.length ? ` — ${r.messages.join('؛ ')}` : ''}</div>
            ))}
          </div>
        </Alert>
      )}
      <ServerDataTable<Submission>
        key={refresh}
        title="صورتحساب‌های سامانه مودیان"
        columns={columns}
        fetchPage={fetchPage}
        rowKey={(s) => s.id}
        defaultSort="source_date"
        defaultDir="desc"
        onItems={setPageItems}
        emptyText="صورتحسابی در صف نیست"
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={allOnPage} onChange={togglePage} /> انتخاب همه‌ی این صفحه</label>
            <span className="text-xs text-[var(--text-tertiary)]">{selected.size.toLocaleString('fa-IR')} انتخاب</span>
            <Button type="button" variant="primary" size="sm" iconStart={<Send size={14} />} loading={pending} onClick={() => run((ids) => sendSubmissionsAction(tenantId, ids), [...selected])}>ارسال موارد انتخاب‌شده</Button>
            <Button type="button" variant="secondary" size="sm" iconStart={<Search size={14} />} disabled={pending} onClick={() => run((ids) => inquireSubmissionsAction(tenantId, ids), [...selected])}>استعلام وضعیت</Button>
            <Button type="button" variant="ghost" size="sm" iconStart={<RotateCcw size={14} />} disabled={pending} onClick={retryErrors}>تلاش مجدد خطادارها</Button>
            <Button type="button" variant="ghost" size="sm" iconStart={<RefreshCw size={14} />} onClick={() => setRefresh((n) => n + 1)}>تازه‌سازی</Button>
          </div>
        }
      />

      {detail && (
        <section className="space-y-3 rounded-xl border border-[var(--border-primary)] p-4 text-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">صورتحساب {detail.source_number} — {SOURCE_LABEL[detail.source_type] ?? detail.source_type}</h3>
            <Button type="button" variant="ghost" size="sm" onClick={() => setDetail(null)}>بستن</Button>
          </div>
          {detail.last_response_message && <Alert variant={detail.status === 'send_error' || detail.status === 'rejected' ? 'danger' : 'info'}>
            <pre className="whitespace-pre-wrap font-sans text-xs">{detail.last_response_message}</pre></Alert>}
          <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
            <div>خریدار: <b>{detail.document?.party.name}</b></div>
            <div>کد/شناسه‌ی ملی: <b dir="ltr">{detail.document?.party.national_id || '—'}</b></div>
            <div>کد اقتصادی: <b dir="ltr">{detail.document?.party.economic_code || '—'}</b></div>
            <div>شناسه‌ی پیگیری رسمی: <b dir="ltr">{detail.official_reference || '—'}</b></div>
          </div>
          <table className="w-full text-xs">
            <thead className="bg-[var(--bg-secondary)]"><tr>{['#', 'قلم', 'مقدار', 'خالص', 'مالیات', 'شناسه‌ی مالیاتی کالا/خدمت (۱۳ رقم)', 'کد واحد سامانه'].map((h) => <th key={h} className="px-2 py-1.5 text-start font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {detail.document?.lines.map((l, i) => {
                const k = `${l.line_type}:${l.item_id}`;
                return (
                  <tr key={i} className="border-t border-[var(--border-primary)]">
                    <td className="px-2 py-1">{(i + 1).toLocaleString('fa-IR')}</td>
                    <td className="px-2 py-1">{l.name} <span className="text-[var(--text-tertiary)]">({l.line_type === 'goods' ? 'کالا' : 'خدمت'})</span></td>
                    <td className="px-2 py-1 tabular-nums">{Number(l.quantity).toLocaleString('fa-IR')} {l.unit}</td>
                    <td className="px-2 py-1 tabular-nums">{money(l.net)}</td>
                    <td className="px-2 py-1 tabular-nums">{money(l.vat_amount)}</td>
                    <td className="px-2 py-1">
                      <form className="flex gap-1" onSubmit={(e) => { e.preventDefault(); const v = new FormData(e.currentTarget).get('code') as string; saveCode(l.line_type, l.item_id, v); }}>
                        <Input name="code" defaultValue={codes[k] ?? ''} inputMode="numeric" dir="ltr" maxLength={13} className="h-8 w-40" aria-label="شناسه‌ی مالیاتی" />
                        <Button type="submit" variant="ghost" size="sm" disabled={pending}>ذخیره</Button>
                      </form>
                    </td>
                    <td className="px-2 py-1">
                      <form className="flex gap-1" title={`کد واحد «${l.unit}» در سامانه (جدول پیوست ۸ دستورالعمل صدور صورتحساب الکترونیکی)`}
                        onSubmit={(e) => { e.preventDefault(); saveUnitCode(l.unit, new FormData(e.currentTarget).get('ucode') as string); }}>
                        <Input name="ucode" defaultValue={unitCodes[l.unit] ?? ''} inputMode="numeric" dir="ltr" maxLength={5} className="h-8 w-20" aria-label={`کد واحد ${l.unit}`} />
                        <Button type="submit" variant="ghost" size="sm" disabled={pending}>ذخیره</Button>
                      </form>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!!detail.attempts?.length && (
            <div>
              <div className="mb-1 text-xs font-semibold text-[var(--text-secondary)]">گزارش تلاش‌ها</div>
              {detail.attempts.map((a, i) => (
                <div key={i} className="border-b border-dashed border-[var(--border-primary)] py-1 text-xs">
                  {formatDate(a.attempted_at)} — {a.kind === 'send' ? 'ارسال' : a.kind === 'inquiry' ? 'استعلام' : 'اعتبارسنجی'}: <b>{a.result}</b>
                  {a.response_message && <span className="text-[var(--text-secondary)]"> — {a.response_message}</span>}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
