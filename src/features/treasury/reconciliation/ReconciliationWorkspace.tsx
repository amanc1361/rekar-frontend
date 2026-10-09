'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, useTransition } from 'react';
import { CheckCheck, FileSpreadsheet, Link2, Lock, Plus, Sparkles, Trash2, Unlink, Upload } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatDate } from '@/lib/utils/format';
import {
  addStatementLinesAction, importStatementAction, reconciliationAction, reconciliationAdaptersAction, reportExcelAction, statementLineAction,
} from '../core/actions';
import { REC_LINE_LABEL, type LedgerLine, type Reconciliation, type StatementLine } from '../core/types';
import { AmountInput, BalanceText, Dialog, downloadBase64, money, ReasonDialog } from '../core/ui';
import { REC_STATUS } from './ReconciliationsList';

const DIR = { in: 'واریز', out: 'برداشت' };
const lineVariant = (s: StatementLine['status']) => (s === 'matched' ? 'success' : s === 'discrepancy' ? 'danger' : 'default');

export function ReconciliationWorkspace({ tenantId, initial, canManage }: { tenantId: string; initial: Reconciliation; canManage: boolean }) {
  const [rec, setRec] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [adapters, setAdapters] = useState<{ key: string; title: string }[]>([]);
  const [adapter, setAdapter] = useState('generic');
  const [manual, setManual] = useState(false);
  const [ml, setMl] = useState({ date: '', direction: 'in' as 'in' | 'out', amount: '', description: '', reference: '' });
  const [matching, setMatching] = useState<StatementLine | null>(null);
  const [reason, setReason] = useState<'reopen' | 'cancel' | null>(null);
  const [pending, start] = useTransition();
  const file = useRef<HTMLInputElement>(null);
  const open = rec.status === 'open' && canManage;
  const s = rec.summary;
  useEffect(() => { reconciliationAdaptersAction(tenantId).then((r) => r.status === 'success' && setAdapters(r.data)); }, [tenantId]);

  const act = (fn: () => Promise<{ status: 'success'; data: Reconciliation } | { status: 'error'; message: string }>, msg?: string) => start(async () => {
    setError(null);
    setNotice(null);
    const r = await fn();
    if (r.status === 'error') return setError(r.message);
    setRec(r.data);
    if (msg) setNotice(msg);
  });
  const recAct = (action: 'suggest' | 'confirm' | 'finalize' | 'reopen' | 'cancel', body: { reason?: string; line_ids?: string[] } = {}) => start(async () => {
    setError(null);
    setNotice(null);
    const r = await reconciliationAction(tenantId, rec.id, action, body);
    if (r.status === 'error') return setError(r.message);
    setRec(r.data.reconciliation);
    setReason(null);
    if (action === 'suggest') setNotice(`${r.data.suggested.toLocaleString('fa-IR')} تطبیق پیشنهاد شد؛ آن‌ها را بررسی و تأیید کنید.`);
  });
  const upload = () => start(async () => {
    const f = file.current?.files?.[0];
    if (!f) return;
    setError(null);
    const form = new FormData();
    form.append('file', f);
    form.append('adapter', adapter);
    const r = await importStatementAction(tenantId, rec.id, form);
    if (file.current) file.current.value = '';
    if (r.status === 'error') return setError(r.message);
    setRec(r.data.reconciliation);
    setNotice(`${r.data.added.toLocaleString('fa-IR')} ردیف جدید از فایل افزوده شد (ردیف‌های خارج از دوره و تراکنش‌های تکراری کنار گذاشته شدند).`);
  });
  const excel = () => start(async () => {
    const r = await reportExcelAction(tenantId, `/treasury/reports/reconciliation/${rec.id}`);
    if (r.status === 'error') return setError(r.message);
    downloadBase64(r.data.data, r.data.filename);
  });
  const card = (label: string, value: React.ReactNode, tone = '') => (
    <div className="rounded-lg border border-[var(--border-primary)] p-3"><div className="text-xs text-[var(--text-tertiary)]">{label}</div><div className={`mt-1 font-semibold ${tone}`}>{value}</div></div>
  );
  const candidates = (l: StatementLine): LedgerLine[] =>
    [...(rec.internal_unmatched ?? [])].sort((a, b) => Number(b.direction === l.direction) - Number(a.direction === l.direction)
      || Number(b.amount === l.amount) - Number(a.amount === l.amount));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <Badge variant={REC_STATUS[rec.status].variant}>{REC_STATUS[rec.status].label}</Badge>
          <span>{rec.account_title}{rec.bank_name ? ` — ${rec.bank_name}` : ''} — {formatDate(rec.period_from)} تا {formatDate(rec.period_to)}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" iconStart={<FileSpreadsheet size={14} />} onClick={excel} loading={pending}>گزارش تطبیق (Excel)</Button>
          {open && <Button variant="outline" iconStart={<Sparkles size={14} />} onClick={() => recAct('suggest')} disabled={pending}>پیشنهاد تطبیق</Button>}
          {open && !!s?.suggested && <Button variant="outline" iconStart={<CheckCheck size={14} />} onClick={() => recAct('confirm')} disabled={pending}>تأیید همه‌ی پیشنهادها</Button>}
          {open && <Button variant="primary" iconStart={<Lock size={14} />} onClick={() => recAct('finalize')} disabled={pending}>نهایی‌سازی</Button>}
          {canManage && rec.status === 'finalized' && <Button variant="outline" onClick={() => setReason('reopen')}>بازگشایی</Button>}
          {open && <Button variant="danger" onClick={() => setReason('cancel')}>ابطال</Button>}
        </div>
      </div>
      {error && !reason && <Alert variant="danger">{error}</Alert>}
      {notice && <Alert variant="success">{notice}</Alert>}
      {s && (
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {card('مانده‌ی صورتحساب', s.statement_closing === null ? '—' : <BalanceText value={s.statement_closing} />)}
          {card('مانده‌ی دفتر (پایان دوره)', <BalanceText value={s.system_balance} />)}
          {card('اختلاف', s.difference === null ? '—' : money(s.difference), s.difference && Number(s.difference) !== 0 ? 'text-[var(--danger)]' : 'text-[var(--success)]')}
          {card('ردیف‌های صورتحساب', `${s.statement_count.toLocaleString('fa-IR')} — تطبیق‌شده ${(s.matched + s.discrepancy).toLocaleString('fa-IR')}`)}
          {card('پیشنهادی / تطبیق‌نشده', `${s.suggested.toLocaleString('fa-IR')} / ${s.unmatched.toLocaleString('fa-IR')}`)}
          {card('عملیات داخلی بی‌رکورد بانکی', s.internal_unmatched.toLocaleString('fa-IR'), s.internal_unmatched ? 'text-[var(--warning,#d97706)]' : '')}
        </div>
      )}
      {open && (
        <div className="flex flex-wrap items-end gap-3 rounded-lg border border-dashed border-[var(--border-primary)] p-3">
          <FormField label="قالب صورتحساب" htmlFor="rc_adapter">
            <select id="rc_adapter" value={adapter} onChange={(e) => setAdapter(e.target.value)} className="h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm">
              {adapters.map((a) => <option key={a.key} value={a.key}>{a.title}</option>)}
            </select>
          </FormField>
          <input ref={file} type="file" accept=".xlsx,.csv" aria-label="فایل صورتحساب" className="text-sm" />
          <Button variant="outline" iconStart={<Upload size={14} />} onClick={upload} disabled={pending}>بارگذاری صورتحساب</Button>
          <Button variant="outline" iconStart={<Plus size={14} />} onClick={() => setManual(true)}>ردیف دستی</Button>
        </div>
      )}
      <div className="overflow-x-auto rounded-lg border border-[var(--border-primary)]">
        <table className="w-full text-sm">
          <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
            <tr>{['تاریخ', 'جهت', 'مبلغ', 'شرح', 'پیگیری', 'وضعیت', 'سند دفتر', ''].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {!rec.lines?.length && <tr><td colSpan={8} className="px-3 py-6 text-center text-[var(--text-tertiary)]">ردیف صورتحسابی ثبت نشده است.</td></tr>}
            {rec.lines?.map((l) => (
              <tr key={l.id} className="border-t border-[var(--border-primary)] align-top">
                <td className="px-3 py-2">{formatDate(l.txn_date)}</td>
                <td className="px-3 py-2">{DIR[l.direction]}</td>
                <td className="px-3 py-2 text-end">{money(l.amount)}</td>
                <td className="px-3 py-2">{l.description}</td>
                <td className="px-3 py-2" dir="ltr">{l.reference}</td>
                <td className="px-3 py-2"><Badge variant={lineVariant(l.status)}>{REC_LINE_LABEL[l.status]}</Badge>{l.match_note && <div className="mt-1 text-xs text-[var(--danger)]">{l.match_note}</div>}</td>
                <td className="px-3 py-2">{l.ledger && (<>
                  <Link className="hover:underline" href={`/tenants/${tenantId}/accounting/journal/${l.ledger.entry_id}`}>سند {l.ledger.document_number.toLocaleString('fa-IR')}</Link>
                  <div className="text-xs text-[var(--text-tertiary)]">{l.ledger.operation} — {formatDate(l.ledger.entry_date)} — {money(l.ledger.amount)}</div>
                </>)}</td>
                <td className="px-3 py-2">
                  {open && (
                    <div className="flex justify-end gap-1">
                      {l.status === 'suggested' && <button type="button" aria-label="تأیید" title="تأیید" onClick={() => recAct('confirm', { line_ids: [l.id] })} className="rounded p-1.5 text-[var(--success)] hover:bg-[var(--bg-secondary)]"><CheckCheck size={15} /></button>}
                      {l.status === 'unmatched' && <button type="button" aria-label="تطبیق دستی" title="تطبیق دستی" onClick={() => setMatching(l)} className="rounded p-1.5 hover:bg-[var(--bg-secondary)]"><Link2 size={15} /></button>}
                      {l.status !== 'unmatched' && <button type="button" aria-label="برداشتن تطبیق" title="برداشتن تطبیق" onClick={() => act(() => statementLineAction(tenantId, rec.id, l.id, 'unmatch'))} className="rounded p-1.5 hover:bg-[var(--bg-secondary)]"><Unlink size={15} /></button>}
                      {l.status === 'unmatched' && <button type="button" aria-label="حذف ردیف" title="حذف ردیف" onClick={() => act(() => statementLineAction(tenantId, rec.id, l.id, 'delete'))} className="rounded p-1.5 text-[var(--danger)] hover:bg-[var(--bg-secondary)]"><Trash2 size={15} /></button>}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!!rec.internal_unmatched?.length && (
        <div>
          <h2 className="mb-2 font-semibold">عملیات داخلی بدون رکورد بانکی (نیازمند بررسی)</h2>
          <div className="overflow-x-auto rounded-lg border border-[var(--border-primary)]">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-[var(--text-secondary)]"><tr>{['تاریخ', 'سند', 'عملیات', 'جهت', 'مبلغ', 'پیگیری', 'شرح'].map((h) => <th key={h} className="px-3 py-2 text-start font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {rec.internal_unmatched.map((l) => (
                  <tr key={l.journal_line_id} className="border-t border-[var(--border-primary)]">
                    <td className="px-3 py-2">{formatDate(l.entry_date)}</td>
                    <td className="px-3 py-2"><Link className="hover:underline" href={`/tenants/${tenantId}/accounting/journal/${l.entry_id}`}>{l.document_number.toLocaleString('fa-IR')}</Link></td>
                    <td className="px-3 py-2">{l.operation}</td>
                    <td className="px-3 py-2">{DIR[l.direction]}</td>
                    <td className="px-3 py-2 text-end">{money(l.amount)}</td>
                    <td className="px-3 py-2" dir="ltr">{l.tracking_reference}</td>
                    <td className="px-3 py-2">{l.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {!!rec.events?.length && (
        <details className="text-sm"><summary className="cursor-pointer text-[var(--text-secondary)]">تاریخچه‌ی تطبیق</summary>
          <ul className="mt-2 space-y-1">{rec.events.map((e, i) => <li key={i}>{formatDate(e.created_at)} — {e.user_name} — {e.event}{e.note ? `: ${e.note}` : ''}</li>)}</ul>
        </details>
      )}
      <p className="text-xs text-[var(--text-tertiary)]">تطبیق بانکی سند حسابداری نمی‌سازد؛ عملیات جاافتاده (مثلاً کارمزد بانکی) را از مسیر عادی خزانه ثبت کنید تا در دفتر بیاید و تطبیق شود.</p>

      {manual && (
        <Dialog title="ردیف دستی صورتحساب" onClose={() => setManual(false)} pending={pending}>
          <div className="grid gap-3 md:grid-cols-2">
            <FormField label="تاریخ" htmlFor="ml_date" required><JalaliDateInput id="ml_date" value={ml.date} onChange={(v) => setMl({ ...ml, date: v })} /></FormField>
            <FormField label="جهت" htmlFor="ml_dir">
              <select id="ml_dir" value={ml.direction} onChange={(e) => setMl({ ...ml, direction: e.target.value as 'in' | 'out' })} className="h-9 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2">
                <option value="in">واریز</option><option value="out">برداشت</option>
              </select>
            </FormField>
            <FormField label="مبلغ" htmlFor="ml_amount" required><AmountInput id="ml_amount" value={ml.amount} onChange={(v) => setMl({ ...ml, amount: v })} /></FormField>
            <FormField label="شماره پیگیری" htmlFor="ml_ref"><Input id="ml_ref" dir="ltr" value={ml.reference} onChange={(e) => setMl({ ...ml, reference: e.target.value })} /></FormField>
            <FormField label="شرح" htmlFor="ml_desc" className="md:col-span-2"><Input id="ml_desc" value={ml.description} onChange={(e) => setMl({ ...ml, description: e.target.value })} /></FormField>
          </div>
          <div className="mt-4 flex justify-end gap-2 border-t border-[var(--border-primary)] pt-3">
            <Button variant="ghost" onClick={() => setManual(false)}>انصراف</Button>
            <Button variant="primary" loading={pending} disabled={!ml.date || !(Number(ml.amount) > 0)}
              onClick={() => { act(() => addStatementLinesAction(tenantId, rec.id, [{ txn_date: ml.date, direction: ml.direction, amount: ml.amount, description: ml.description, reference: ml.reference }])); setManual(false); setMl({ ...ml, amount: '', description: '', reference: '' }); }}>افزودن</Button>
          </div>
        </Dialog>
      )}
      {matching && (
        <Dialog title={`تطبیق دستی — ${DIR[matching.direction]} ${money(matching.amount)} در ${formatDate(matching.txn_date)}`} onClose={() => setMatching(null)} pending={pending} wide>
          {!rec.internal_unmatched?.length ? <p className="text-[var(--text-tertiary)]">ردیف دفتر بی‌تطبیقی در این دوره نیست.</p> : (
            <ul className="divide-y divide-[var(--border-primary)]">
              {candidates(matching).map((c) => (
                <li key={c.journal_line_id} className="flex items-center justify-between gap-3 py-2">
                  <span>{formatDate(c.entry_date)} — سند {c.document_number.toLocaleString('fa-IR')} — {c.operation} — {DIR[c.direction]} {money(c.amount)}
                    {c.direction !== matching.direction || c.amount !== matching.amount ? <span className="ms-2 text-xs text-[var(--danger)]">(با مغایرت)</span> : null}</span>
                  <Button size="sm" variant="outline" disabled={pending}
                    onClick={() => { act(() => statementLineAction(tenantId, rec.id, matching.id, 'match', { journal_line_id: c.journal_line_id })); setMatching(null); }}>تطبیق</Button>
                </li>
              ))}
            </ul>
          )}
        </Dialog>
      )}
      {reason && (
        <ReasonDialog title={reason === 'reopen' ? 'بازگشایی تطبیق' : 'ابطال تطبیق'} actionLabel={reason === 'reopen' ? 'بازگشایی' : 'ابطال'} pending={pending} error={error}
          onClose={() => setReason(null)} onConfirm={(r) => recAct(reason, { reason: r })}
          description={reason === 'reopen' ? 'تطبیق دوباره باز می‌شود و خلاصه‌ی ثابت‌شده کنار می‌رود؛ تاریخچه می‌ماند.' : 'تطبیق ابطال می‌شود؛ ردیف‌ها و تاریخچه می‌مانند.'} />
      )}
    </div>
  );
}
