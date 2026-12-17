'use client';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { AlertTriangle, Eye, History, RefreshCw, RotateCcw, Search, Send, Trash2, WalletCards } from 'lucide-react';
import { Alert, Badge, Button, Input } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { ServerDataTable, type ServerColumn } from '@/components/ui/ServerDataTable';
import type { ListParams } from '@/lib/list/params';
import { formatDate, toEn } from '@/lib/utils/format';
import { resolveTaxUnitCode } from './unitCodes';
import { voidSubmissionAction, deleteItemCodeAction, getSubmissionAction, inquireSubmissionsAction, invoiceCatalogAction, itemCodesAction, listSubmissionsAction, moadianPaymentsAction, moadianReportAction, officialInquiriesAction, sendMoadianPaymentAction, sendSubmissionsAction, setLineCodesAction, taxpayerAction, unitCodesAction, workbenchStatusAction } from './actions';
import type { BatchResult, InvoiceCatalog, MoadianPayment, MoadianReport, OfficialInquiry, Submission, SubmissionStatus, TaxpayerResult, WorkbenchStatus } from './types';
import { SOURCE_LABEL, STATUS_LABEL } from './types';

const money = (v: string) => v != null && v !== '' && Number.isFinite(Number(v)) ? Number(v).toLocaleString('fa-IR') : '—';
const VARIANT: Record<SubmissionStatus, 'success' | 'warning' | 'danger' | 'default'> = {
  ready: 'default', sending: 'warning', submitted: 'success', accepted: 'success', rejected: 'danger', send_error: 'danger', withdrawn: 'default',
};
const OUTCOME: Record<BatchResult['outcome'], string> = { sent: 'ارسال شد', pending: 'در انتظار بازیابی', invalid: 'نامعتبر', failed: 'خطا', skipped: 'رد شد', inquired: 'استعلام شد' };
const DAY = 24 * 60 * 60 * 1000;
type QueueTab = 'unsent' | 'submitted' | 'accepted' | 'rejected';
const QUEUE_TABS: { key: QueueTab; label: string; statuses: string }[] = [
  { key: 'unsent', label: 'هنوز ارسال نشده', statuses: 'ready,sending,send_error' },
  { key: 'submitted', label: 'ارسال‌شده', statuses: 'submitted' },
  { key: 'accepted', label: 'پذیرفته‌شده', statuses: 'accepted' },
  { key: 'rejected', label: 'ردشده', statuses: 'rejected' },
];
const issueTime = (date: string) => new Date(`${date.slice(0, 10)}T12:00:00+03:30`).getTime();
const daysSinceIssue = (date: string) => Math.max(0, Math.floor((Date.now() - issueTime(date)) / DAY));
const isArticle9 = (s: Submission) => Date.now() - issueTime(s.source_date) > 12 * DAY;

/**
 * صف سامانه مودیان: انتخاب ردیف‌ها و «ارسال موارد انتخاب‌شده» (فقط همان‌ها)، نتیجه‌ی هر سند،
 * استعلام وضعیت، تلاش مجدد خطادارها، جزئیات با شناسه‌ی مالیاتی اقلام و گزارش تلاش‌ها.
 */
export function MoadianQueue({ tenantId }: { tenantId: string }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pageItems, setPageItems] = useState<Submission[]>([]);
  const [queueTab, setQueueTab] = useState<QueueTab>('unsent');
  const [results, setResults] = useState<BatchResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [detail, setDetail] = useState<Submission | null>(null);
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [unitCodes, setUnitCodes] = useState<Record<string, string>>({});
  const [report, setReport] = useState<MoadianReport | null>(null);
  const [workbench, setWorkbench] = useState<WorkbenchStatus[] | null>(null);
  const [catalog, setCatalog] = useState<InvoiceCatalog | null>(null);
  const [officialInquiries, setOfficialInquiries] = useState<OfficialInquiry[] | null>(null);
  const [payments, setPayments] = useState<MoadianPayment[]>([]);
  const [taxpayer, setTaxpayer] = useState<TaxpayerResult | null>(null);
  const [mappingMessage, setMappingMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const [reportRange, setReportRange] = useState('');
  const [reportError, setReportError] = useState('');
  const [moreActions, setMoreActions] = useState(false);
  const fetchPage = useCallback((p: ListParams) => listSubmissionsAction(tenantId, p), [tenantId]);
  const activeQueueTab = QUEUE_TABS.find((tab) => tab.key === queueTab) ?? QUEUE_TABS[0];
  const canSendFromTab = queueTab === 'unsent' || queueTab === 'rejected';
  useEffect(() => {
    let current = true;
    setReport(null); setReportError('');
    void moadianReportAction(tenantId, reportRange).then((r) => {
      if (!current) return;
      if (r.status === 'success') setReport(r.data);
      else setReportError(r.message);
    });
    return () => { current = false; };
  }, [tenantId, refresh, reportRange]);
  useEffect(() => {
    let current = true;
    void invoiceCatalogAction(tenantId).then((r) => { if (current && r.status === 'success') setCatalog(r.data); });
    return () => { current = false; };
  }, [tenantId]);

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
  const retryErrors = () => {
    const failed = pageItems.filter((i) => (i.status === 'send_error' || i.status === 'rejected') && !isArticle9(i)).map((i) => i.id);
    if (!failed.length) return setError('خطای داخل مهلت عادی در این صفحه وجود ندارد؛ موارد دیرهنگام را انتخاب و با دکمه ماده ۹ ارسال کنید');
    run((ids) => sendSubmissionsAction(tenantId, ids, 'ordinary'), failed);
  };
  const retryDetail = async (submission: Submission) => {
    const rule = submission.send_rule === 'article9' || isArticle9(submission) ? 'article9' : 'ordinary';
    if (rule === 'article9' && submission.send_rule !== 'article9') {
      const ok = await confirmAction(`صورتحساب ${submission.source_number} از مهلت ارسال عادی گذشته است و با قاعده ماده ۹ و تاریخ ثبت زمان فعلی ارسال می‌شود. این عملیات به‌معنای حذف خودکار جرایم نیست.`,
        { title: 'تأیید ارسال مجدد با قاعده ماده ۹', confirmLabel: 'تأیید و ارسال ماده ۹', danger: true });
      if (!ok) return;
    }
    start(async () => {
      setError(null); setMappingMessage(null);
      const r = await sendSubmissionsAction(tenantId, [submission.id], rule);
      if (r.status === 'error') return setMappingMessage({ ok: false, text: r.message });
      setResults(r.data);
      const result = r.data[0];
      if (result?.outcome === 'invalid' || result?.outcome === 'failed' || result?.outcome === 'skipped') {
        setMappingMessage({ ok: false, text: result.messages?.join('؛ ') || 'ارسال مجدد انجام نشد.' });
      } else {
        setMappingMessage({ ok: true, text: 'ارسال مجدد با همان شماره مالیاتی انجام شد؛ برای دریافت نتیجه رسمی، استعلام وضعیت را اجرا کنید.' });
      }
      const updated = await getSubmissionAction(tenantId, submission.id);
      if (updated.status === 'success') setDetail(updated.data);
      setRefresh((n) => n + 1);
    });
  };
  const sendOrdinary = () => {
    const ids = pageItems.filter((s) => selected.has(s.id) && !isArticle9(s)).map((s) => s.id);
    run((chosen) => sendSubmissionsAction(tenantId, chosen, 'ordinary'), ids);
  };
  const sendArticle9 = async () => {
    const rows = pageItems.filter((s) => selected.has(s.id) && isArticle9(s));
    if (!rows.length) return setError('صورتحساب خارج از مهلتی انتخاب نشده است');
    const details = rows.map((s) => `صورتحساب ${s.source_number}: تاریخ صدور ${formatDate(s.source_date)}، ${daysSinceIssue(s.source_date).toLocaleString('fa-IR')} روز گذشته`).join('\n');
    const ok = await confirmAction(`${details}\n\nاین صورتحساب‌ها با قاعده ماده ۹ و تاریخ ثبت زمان فعلی ارسال می‌شوند و در بخش صورتحساب‌های موضوع ماده ۹ کارپوشه قرار می‌گیرند. این عملیات به‌معنای حذف خودکار جرایم نیست.`, { title: 'تأیید ارسال با قاعده ماده ۹', confirmLabel: 'تأیید و ارسال ماده ۹', danger: true });
    if (ok) run((ids) => sendSubmissionsAction(tenantId, ids, 'article9'), rows.map((s) => s.id));
  };
  const changeQueueTab = (tab: QueueTab) => {
    setQueueTab(tab);
    setSelected(new Set());
    setPageItems([]);
  };
  const refreshWorkbench = () => start(async () => {
    if (!selected.size) return setError('صورتحسابی انتخاب نشده است');
    const r = await workbenchStatusAction(tenantId, [...selected]);
    if (r.status === 'error') return setError(r.message);
    setWorkbench(r.data); setError(null); setRefresh((n) => n + 1);
  });
  const refreshOfficialInquiries = (params = '') => start(async () => {
    const r = await officialInquiriesAction(tenantId, params);
    if (r.status === 'error') return setError(r.message);
    setOfficialInquiries(r.data); setError(null);
  });
  const filterOfficialInquiries = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); const q = new URLSearchParams();
    for (const k of ['from', 'to', 'status']) { const v = String(f.get(k) ?? '').trim(); if (v) q.set(k, v); }
    const uid = String(f.get('uid') ?? '').trim(); if (uid) q.append('uid', uid);
    refreshOfficialInquiries(q.toString());
  };
  const filterReport = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = new FormData(e.currentTarget); const q = new URLSearchParams();
    for (const k of ['from', 'to']) { const v = String(f.get(k) ?? '').trim(); if (v) q.set(k, v); }
    setReportRange(q.toString());
  };
  const lookupTaxpayer = (e: React.FormEvent<HTMLFormElement>) => start(async () => {
    e.preventDefault(); const code = String(new FormData(e.currentTarget).get('economic_code') ?? '').trim();
    if (!code) return setError('کد اقتصادی را وارد کنید');
    const r = await taxpayerAction(tenantId, code); if (r.status === 'error') return setError(r.message);
    setTaxpayer(r.data); setError(null);
  });

  const openDetail = (id: string) => start(async () => {
    const [d, c, u, p] = await Promise.all([getSubmissionAction(tenantId, id), itemCodesAction(tenantId), unitCodesAction(tenantId), moadianPaymentsAction(tenantId, id)]);
    if (d.status === 'error') return setError(d.message);
    setMappingMessage(null);
    setDetail(d.data);
    setCodes(c.status === 'success' ? c.data : {});
    setUnitCodes(u.status === 'success' ? u.data : {});
    setPayments(p.status === 'success' ? p.data : []);
  });
  const saveLineCodes = (lineType: string, itemId: string, unit: string, itemCode: string, unitCode: string) => start(async () => {
    setMappingMessage(null);
    const r = await setLineCodesAction(tenantId, { item_type: lineType, item_id: itemId, item_code: toEn(itemCode).trim(), unit_name: unit, unit_code: toEn(unitCode).trim() });
    if (r.status === 'error') return setMappingMessage({ ok: false, text: `ذخیره نگاشت ردیف ناموفق بود: ${r.message}` });
    const itemKey = `${lineType}:${itemId}`;
    if (!r.data.items[itemKey] || !resolveTaxUnitCode(r.data.units, lineType, itemId, unit)) return setMappingMessage({ ok: false, text: 'پاسخ ذخیره موفق بود، اما نگاشت در بازخوانی پایگاه داده دیده نشد.' });
    setCodes(r.data.items);
    setUnitCodes(r.data.units);
    setError(null);
    setMappingMessage({ ok: true, text: `شناسه مالیاتی کالا و کد واحد «${unit}» با هم ذخیره و از پایگاه داده بازخوانی شدند.` });
  });
  const deleteItemCode = async (lineType: string, itemId: string, name: string) => {
    if (!await confirmAction(`شناسه مالیاتی ثبت‌شده برای «${name}» حذف شود؟ پس از حذف، این قلم تا انتخاب شناسه جدید قابل ارسال به سامانه مودیان نیست.`, { danger: true, confirmLabel: 'حذف شناسه' })) return;
    start(async () => {
      setMappingMessage(null);
      const r = await deleteItemCodeAction(tenantId, lineType, itemId);
      if (r.status === 'error') return setMappingMessage({ ok: false, text: r.message });
      const key = `${lineType}:${itemId}`;
      setCodes((current) => { const next = { ...current }; delete next[key]; return next; });
      setMappingMessage({ ok: true, text: `شناسه مالیاتی «${name}» حذف شد.` });
    });
  };
  const sendPayment = (e: React.FormEvent<HTMLFormElement>) => start(async () => {
    e.preventDefault();
    if (!detail) return;
    const f = new FormData(e.currentTarget);
    const localDate = new Date(`${f.get('payment_date')}T${f.get('payment_time')}`);
    if (!Number.isFinite(localDate.getTime())) return setError('تاریخ و ساعت پرداخت را بررسی کنید.');
    const r = await sendMoadianPaymentAction(tenantId, detail.id, { amount: String(f.get('amount')), method: String(f.get('method')),
      payment_date: localDate.toISOString(), terminal_number: String(f.get('terminal_number') ?? ''), reference_number: String(f.get('reference_number') ?? '') });
    if (r.status === 'error') return setError(r.message);
    setError(null); setResults([{ id: detail.id, number: detail.source_number, outcome: 'sent', status: detail.status, messages: [`پرداخت رسمی: ${r.data.status}${r.data.message ? ` — ${r.data.message}` : ''}`] }]);
    const p = await moadianPaymentsAction(tenantId, detail.id); if (p.status === 'success') setPayments(p.data);
  });

  const columns: ServerColumn<Submission>[] = [
    { key: 'select', header: '', sortable: false, filterable: false, width: '2.5rem', value: () => '',
      render: (s) => <input type="checkbox" aria-label={`انتخاب ${s.source_number}`} checked={selected.has(s.id)} onChange={() => toggle(s.id)} /> },
    { key: 'source_number', header: 'شماره فاکتور', width: '5rem', render: (s) => <span className="tabular-nums">{s.source_number}</span> },
    { key: 'source_date', header: 'تاریخ صورتحساب', kind: 'date', width: '6.5rem', render: (s) => formatDate(s.source_date), value: (s) => formatDate(s.source_date) },
    { key: 'party_name', header: 'طرف حساب', width: '6rem' },
    { key: 'status', header: 'وضعیت', kind: 'enum', width: '5rem', options: Object.entries(STATUS_LABEL).map(([value, label]) => ({ value, label })),
      render: (s) => <Badge variant={VARIANT[s.status]} size="sm" title={s.last_response_message || undefined}>{STATUS_LABEL[s.status]}</Badge>,
      value: (s) => STATUS_LABEL[s.status] },
    { key: 'total_amount', header: 'مبلغ', kind: 'number', align: 'end', width: '6rem', render: (s) => <span className="tabular-nums">{money(s.total_amount)}</span> },
    { key: 'tax_amount', header: 'مالیات', kind: 'number', align: 'end', width: '5rem', render: (s) => <span className="tabular-nums">{money(s.tax_amount)}</span> },
    { key: 'source_type', header: 'نوع سند', kind: 'enum', width: '5rem', options: Object.entries(SOURCE_LABEL).map(([value, label]) => ({ value, label })),
      render: (s) => SOURCE_LABEL[s.source_type] ?? s.source_type, value: (s) => SOURCE_LABEL[s.source_type] ?? s.source_type },
    { key: 'send_rule', header: 'قاعده ارسال', sortable: false, filterable: false, width: '7.25rem', value: (s) => isArticle9(s) ? 'ماده ۹' : 'عادی',
      render: (s) => <Badge size="sm" variant={isArticle9(s) ? 'warning' : 'success'}>{isArticle9(s) ? `ماده ۹ · ${daysSinceIssue(s.source_date).toLocaleString('fa-IR')} روز` : 'داخل مهلت عادی'}</Badge> },
    { key: 'actions', header: '', sortable: false, filterable: false, width: '3rem', value: () => '',
      render: (s) => <button type="button" title="مشاهده جزئیات" aria-label="مشاهده جزئیات" onClick={() => openDetail(s.id)}
        className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--bg-secondary)] hover:text-[var(--text-primary)]"><Eye size={14} /></button> },
  ];

  return (
    <div className="space-y-2">
      {error && <Alert variant="danger">{error}</Alert>}
      <section aria-label="خلاصه صورتحساب‌ها" className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-lg border border-[var(--border-primary)] px-3 py-2 text-xs">
        <span className="font-semibold">{reportRange ? 'خلاصه بازه گزارش' : 'خلاصه یک ماه اخیر'}</span>
        {reportError ? <span role="alert">{reportError}</span> : !report ? <span role="status">در حال دریافت آمار…</span> :
          [['کل صورتحساب‌ها', report.total], ['نیازمند اقدام', report.needs_action], ['در انتظار بیش از ۲۴ ساعت', report.pending_over_24_hours],
            ['مبلغ صورتحساب‌ها', money(report.amount)], ['مالیات', money(report.tax_amount)]].map(([label, value]) =>
            <span key={label} className="inline-flex items-baseline gap-1.5 whitespace-nowrap"><span className="text-[var(--text-secondary)]">{label}</span>
              <b className="tabular-nums">{typeof value === 'number' ? value.toLocaleString('fa-IR') : value ?? '—'}</b></span>)}
      </section>
      <div className="flex flex-wrap items-start gap-2">
      <details className="min-w-0 rounded-lg border border-[var(--border-primary)] px-3 py-1.5 open:w-full">
        <summary className="cursor-pointer text-xs font-medium">گزارش و استعلام‌های رسمی</summary>
        <div className="mt-3 grid gap-3 xl:grid-cols-3">
          <form className="space-y-2 rounded-lg bg-[var(--bg-secondary)] p-3" onSubmit={filterReport}>
            <b className="text-xs">بازه گزارش داخلی</b><div className="flex gap-2"><Input type="date" name="from" aria-label="از تاریخ گزارش" /><Input type="date" name="to" aria-label="تا تاریخ گزارش" /></div>
            <Button type="submit" size="sm" variant="secondary" loading={pending}>اعمال گزارش</Button>
            {report?.by_status.map((x) => <div key={x.status} className="flex justify-between text-xs"><span>{STATUS_LABEL[x.status] ?? x.status}</span><span>{x.count.toLocaleString('fa-IR')} · {money(x.amount)}</span></div>)}
          </form>
          <form className="space-y-2 rounded-lg bg-[var(--bg-secondary)] p-3" onSubmit={filterOfficialInquiries}>
            <b className="text-xs">جست‌وجو در سامانه مودیان</b><div className="grid grid-cols-2 gap-2"><Input type="date" name="from" aria-label="از تاریخ استعلام رسمی" /><Input type="date" name="to" aria-label="تا تاریخ استعلام رسمی" /></div>
            <div className="flex gap-2"><select name="status" aria-label="وضعیت رسمی" className="h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-xs"><option value="">همه وضعیت‌ها</option><option value="SUCCESS">موفق</option><option value="FAILED">ردشده</option><option value="IN_PROGRESS">در حال بررسی</option><option value="TIMEOUT">مهلت‌گذشته</option></select><Input name="uid" dir="ltr" placeholder="UID اختیاری" aria-label="UID رسمی" /></div>
            <Button type="submit" size="sm" variant="secondary" loading={pending}>جست‌وجوی رسمی</Button>
          </form>
          <form className="space-y-2 rounded-lg bg-[var(--bg-secondary)] p-3" onSubmit={lookupTaxpayer}>
            <b className="text-xs">استعلام مشخصات مؤدی</b><Input required name="economic_code" dir="ltr" placeholder="کد اقتصادی" aria-label="کد اقتصادی مؤدی" />
            <Button type="submit" size="sm" variant="secondary" loading={pending}>استعلام مؤدی</Button>
            {taxpayer && <div className="text-xs"><b>{taxpayer.name || 'بدون نام'}</b><div>وضعیت: {taxpayer.status || '—'}</div><div>شناسه ملی: <span dir="ltr">{taxpayer.national_id || '—'}</span></div></div>}
          </form>
        </div>
      </details>
      {catalog && <details className="min-w-0 rounded-lg border border-[var(--border-primary)] px-3 py-1.5 open:w-full">
        <summary className="cursor-pointer text-xs font-medium">انواع و الگوهای صورتحساب V7.9</summary>
        <div className="mt-3 grid gap-2 md:grid-cols-3">{catalog.types.map((t) => <div key={t.type} className="rounded-lg border border-[var(--border-primary)] p-2 text-xs">
          <div className="flex items-center justify-between"><b>{t.title}</b><Badge size="sm" variant={t.available ? 'success' : 'default'}>{t.available ? 'قابل تولید' : 'منتظر منبع واقعی'}</Badge></div>
          <div className="mt-1 text-[var(--text-tertiary)]">{t.description}</div>
        </div>)}</div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{catalog.patterns.map((p) => <div key={p.pattern} className="rounded-lg bg-[var(--bg-secondary)] p-2 text-xs">
          <div className="flex items-center justify-between gap-2"><b>الگوی {p.pattern}: {p.title}</b><Badge size="sm" variant={p.adapter_available ? 'success' : 'default'}>{p.adapter_available ? 'فعال' : `منتظر ماژول ${p.owning_module}`}</Badge></div>
          <div className="mt-1 text-[var(--text-tertiary)]">انواع مجاز: {p.allowed_types.join('، ')} · موضوعات مجاز: {p.allowed_subjects.map((x) => catalog.subjects.find((s) => s.value === x)?.title).join('، ')}</div>
          {p.adapter_available && <div className="mt-1 text-[var(--success)]">قابل تولید اکنون: نوع {p.available_types.join('، ')} · {p.available_subjects.map((x) => catalog.subjects.find((s) => s.value === x)?.title).join('، ')}</div>}
        </div>)}</div>
      </details>}
      </div>
      {workbench && <Alert variant="info"><div className="space-y-1 text-xs"><b>وضعیت در کارپوشه مودیان</b>{workbench.map((x) => <div key={x.tax_id} dir="rtl">
        <span dir="ltr">{x.tax_id}</span>: {x.invoice_status || x.error || 'بدون وضعیت'}{x.article6_status ? ` — ماده ۶: ${x.article6_status}` : ''}</div>)}</div></Alert>}
      {officialInquiries && <details open className="rounded-xl border border-[var(--border-primary)] p-3">
        <summary className="cursor-pointer text-sm font-semibold">نتایج رسمی ۲۴ ساعت اخیر ({officialInquiries.length.toLocaleString('fa-IR')})</summary>
        <div className="mt-2 max-h-72 space-y-2 overflow-auto text-xs">{officialInquiries.length === 0 ? <div className="text-[var(--text-tertiary)]">نتیجه‌ای برنگشت.</div> : officialInquiries.map((x) =>
          <div key={`${x.uid}-${x.reference_number}`} className="rounded-lg bg-[var(--bg-secondary)] p-2">
            <div className="flex flex-wrap items-center gap-2"><Badge size="sm" variant={x.status === 'SUCCESS' ? 'success' : x.status === 'FAILED' ? 'danger' : 'warning'}>{x.status}</Badge>
              <span>UID: <b dir="ltr">{x.uid}</b></span><span>پیگیری: <b dir="ltr">{x.reference_number}</b></span></div>
            {[...(x.errors ?? []), ...(x.warnings ?? [])].map((m) => <div key={`${m.code}-${m.message}`} className="mt-1"><b dir="ltr">{m.code}</b> — {m.message}</div>)}
          </div>)}</div>
      </details>}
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
      <div role="tablist" aria-label="وضعیت صورتحساب‌های مودیان" className="flex max-w-full gap-1 overflow-x-auto rounded-lg bg-[var(--bg-secondary)] p-1">
        {QUEUE_TABS.map((tab) => (
          <button key={tab.key} type="button" role="tab" aria-selected={queueTab === tab.key}
            onClick={() => changeQueueTab(tab.key)}
            className={`h-8 shrink-0 rounded-md px-3 text-xs ${queueTab === tab.key ? 'bg-[var(--bg-primary)] font-semibold shadow-sm' : 'text-[var(--text-secondary)]'}`}>
            {tab.label}
          </button>
        ))}
      </div>
      <ServerDataTable<Submission>
        refreshKey={refresh}
        title="صورتحساب‌های سامانه مودیان"
        columns={columns}
        fetchPage={fetchPage}
        extra={{ 'f.status.in': activeQueueTab.statuses }}
        rowKey={(s) => s.id}
        filterLayout="collapsible"
        defaultSort="source_number"
        defaultDir="desc"
        onItems={setPageItems}
        emptyText="صورتحسابی در صف نیست"
        toolbar={
          <div className="contents">
            <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" checked={allOnPage} onChange={togglePage} /> انتخاب صفحه</label>
            {selected.size > 0 && <span className="text-xs text-[var(--text-tertiary)]">{selected.size.toLocaleString('fa-IR')} انتخاب</span>}
            {canSendFromTab && <Button className="h-8 px-2.5 text-xs" type="button" variant="primary" size="sm" iconStart={<Send size={14} />} loading={pending} onClick={sendOrdinary}>ارسال عادی</Button>}
            {canSendFromTab && <Button className="h-8 px-2.5 text-xs" type="button" variant="secondary" size="sm" iconStart={<AlertTriangle size={14} />} loading={pending} onClick={() => void sendArticle9()}>ارسال با قاعده ماده ۹</Button>}
            <Button className="h-8 px-2.5 text-xs" type="button" variant="secondary" size="sm" iconStart={<Search size={14} />} disabled={pending} onClick={() => run((ids) => inquireSubmissionsAction(tenantId, ids), [...selected])}>استعلام وضعیت</Button>
            <Button className="h-8 px-2.5 text-xs" type="button" variant="ghost" size="sm" iconStart={<RefreshCw size={14} />} onClick={() => setRefresh((n) => n + 1)}>تازه‌سازی</Button>
            <Button className="h-8 px-2.5 text-xs" type="button" size="sm" variant="ghost" aria-expanded={moreActions} onClick={() => setMoreActions(!moreActions)}>عملیات بیشتر</Button>
            {moreActions && <div className="flex w-full flex-wrap gap-1">
            <Button className="h-8 px-2.5 text-xs" type="button" variant="secondary" size="sm" iconStart={<Search size={14} />} disabled={pending} onClick={refreshWorkbench}>وضعیت کارپوشه</Button>
            <Button className="h-8 px-2.5 text-xs" type="button" variant="secondary" size="sm" iconStart={<History size={14} />} disabled={pending} onClick={() => refreshOfficialInquiries()}>سوابق رسمی ۲۴ ساعت</Button>
            <Button className="h-8 px-2.5 text-xs" type="button" variant="ghost" size="sm" iconStart={<RotateCcw size={14} />} disabled={pending} onClick={retryErrors}>تلاش مجدد خطادارهای عادی</Button>
            </div>}
          </div>
        }
      />

      {detail && (
        <section className="space-y-3 rounded-xl border border-[var(--border-primary)] p-4 text-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">صورتحساب {detail.source_number} — {SOURCE_LABEL[detail.source_type] ?? detail.source_type}</h3>
            <div className="flex items-center gap-2">
              {['SALE_INVOICE', 'SALE_RETURN'].includes(detail.source_type) && detail.status === 'accepted' && detail.official_tax_id && [1, 4].includes(detail.invoice_subject) &&
                <Button type="button" variant="secondary" size="sm" loading={pending} onClick={() => {
                  if (window.confirm(`ابطال مالیاتی صورتحساب ${detail.source_number} با شناسه ${detail.official_tax_id} ارسال شود؟ این کار سند حسابداری و موجودی انبار را تغییر نمی‌دهد.`)) {
                    run(() => voidSubmissionAction(tenantId, detail.id), [detail.id]);
                    setDetail(null);
                  }
                }}>ارسال ابطال</Button>}
              {(detail.status === 'rejected' || detail.status === 'send_error') &&
                <Button type="button" variant="primary" size="sm" iconStart={<RotateCcw size={14} />} loading={pending} onClick={() => void retryDetail(detail)}>ارسال مجدد پس از رفع خطا</Button>}
              <Button type="button" variant="ghost" size="sm" onClick={() => setDetail(null)}>بستن</Button>
            </div>
          </div>
          {detail.status === 'rejected' && <Alert variant="warning">این صورتحساب توسط سامانه رد شده و پذیرفته نشده است. پس از اصلاح علت خطا، ارسال مجدد با همان شماره مالیاتی و پرچم رسمی retry انجام می‌شود.</Alert>}
          {mappingMessage && <Alert variant={mappingMessage.ok ? 'success' : 'danger'}>{mappingMessage.text}</Alert>}
          {detail.last_response_message && <Alert variant={detail.status === 'send_error' || detail.status === 'rejected' ? 'danger' : 'info'}>
            <div className="mb-1 text-xs font-semibold">آخرین نتیجه ارسال/اعتبارسنجی قبلی</div>
            <pre className="whitespace-pre-wrap font-sans text-xs">{detail.last_response_message}</pre></Alert>}
          {!!detail.official_errors?.length && <Alert variant="danger">{detail.official_errors.map((x) => <div key={`${x.code}-${x.message}`}><b dir="ltr">{x.code}</b> — {x.message}</div>)}</Alert>}
          {!!detail.official_warnings?.length && <Alert variant="warning">{detail.official_warnings.map((x) => <div key={`${x.code}-${x.message}`}><b dir="ltr">{x.code}</b> — {x.message}</div>)}</Alert>}
          <div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-4">
            <div>خریدار: <b>{detail.document?.party.name}</b></div>
            <div>کد/شناسه‌ی ملی: <b dir="ltr">{detail.document?.party.national_id || '—'}</b></div>
            <div>کد اقتصادی: <b dir="ltr">{detail.document?.party.economic_code || '—'}</b></div>
            <div>شناسه‌ی پیگیری رسمی: <b dir="ltr">{detail.official_reference || '—'}</b></div>
            <div>UID رسمی: <b dir="ltr">{detail.official_uid || '—'}</b></div>
            <div>نوع/الگو/موضوع: <b>{detail.invoice_type} / {detail.invoice_pattern} / {detail.invoice_subject}</b></div>
            <div>نسخه اتصال: <b dir="ltr">API {detail.api_version.toUpperCase()}</b></div>
            <div>Adapter: <b dir="ltr">{detail.invoice_adapter ? `${detail.invoice_adapter}@${detail.invoice_schema_version}` : '—'}</b></div>
            <div>وضعیت کارپوشه: <b>{detail.workbench_data?.invoice_status || detail.workbench_data?.error || '—'}</b></div>
            <div>قاعده ارسال: <b>{detail.send_rule === 'article9' ? 'موضوع ماده ۹' : 'عادی'}</b></div>
            <div>تاریخ ثبت ارسالی: <b>{detail.registered_at ? formatDate(detail.registered_at) : '—'}</b></div>
          </div>
          {detail.invoice_subject !== 3 && detail.document && <div>روش تسویه فاکتور {detail.document.settlement_type === 'credit' ? 'نسیه' : detail.document.settlement_type === 'cash' ? 'نقدی' : 'ترکیبی'}</div>}
          {detail.source_type !== 'SALE_VOIDED' && detail.invoice_subject !== 3 && (detail.document?.settlement_type === 'credit' || detail.document?.settlement_type === 'mixed') && detail.official_tax_id &&
            <form className="grid gap-2 rounded-lg border border-[var(--border-primary)] p-3 md:grid-cols-6" onSubmit={sendPayment}>
              <div className="md:col-span-6 flex items-center gap-2 text-xs font-semibold"><WalletCards size={15} /> ثبت پرداخت صورتحساب نسیه/نقد-نسیه در سامانه مودیان</div>
              <Input required name="amount" inputMode="decimal" dir="ltr" placeholder="مبلغ پرداخت" aria-label="مبلغ پرداخت" />
              <select required name="method" aria-label="روش پرداخت" className="h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-xs">
                <option value="TRANSFER">انتقال به حساب</option><option value="CHEQUE">چک</option><option value="CASH">نقد</option><option value="POS">پوز</option>
                <option value="INTERNET">درگاه اینترنتی</option><option value="CARD">کارت‌به‌کارت</option><option value="BARTER">تهاتر</option><option value="OTHER">سایر</option>
              </select>
              <Input required type="date" name="payment_date" aria-label="تاریخ پرداخت" />
              <Input required type="time" name="payment_time" aria-label="ساعت پرداخت" />
              <Input name="terminal_number" dir="ltr" placeholder="شماره پایانه (اختیاری)" aria-label="شماره پایانه" />
              <Input name="reference_number" dir="ltr" placeholder="شماره مرجع" aria-label="شماره مرجع پرداخت" />
              <Button type="submit" size="sm" variant="primary" loading={pending}>ارسال پرداخت</Button>
            </form>}
          {payments.length > 0 && <div className="rounded-lg border border-[var(--border-primary)] p-3 text-xs">
            <div className="mb-2 font-semibold">تاریخچه پرداخت‌های اعلام‌شده</div>
            <div className="space-y-1">{payments.map((p) => <div key={p.id} className="flex flex-wrap gap-x-3 border-t border-dashed border-[var(--border-primary)] py-1 first:border-0">
              <span>{formatDate(p.payment_date)}</span><span>{money(p.amount)} ریال</span><span>{p.method}</span><b>{p.request_status}</b>
              {p.reference_number && <span>مرجع: <span dir="ltr">{p.reference_number}</span></span>}{p.response_message && <span>{p.response_message}</span>}
            </div>)}</div>
          </div>}
          <table className="w-full text-xs">
            <thead className="bg-[var(--bg-secondary)]"><tr>{['#', 'قلم', 'مقدار', 'خالص', 'مالیات', 'شناسه‌ی مالیاتی کالا/خدمت (۱۳ رقم)', 'کد واحد سامانه'].map((h) => <th key={h} className="px-2 py-1.5 text-start font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {detail.document?.lines.map((l, i) => {
                const k = `${l.line_type}:${l.item_id}`;
                const mappingFormId = `tax-line-mapping-${l.item_id}-${i}`;
                return (
                  <tr key={i} className="border-t border-[var(--border-primary)]">
                    <td className="px-2 py-1">{(i + 1).toLocaleString('fa-IR')}</td>
                    <td className="px-2 py-1">{l.name} <span className="text-[var(--text-tertiary)]">({l.line_type === 'goods' ? 'کالا' : 'خدمت'})</span></td>
                    <td className="px-2 py-1 tabular-nums">{Number(l.quantity).toLocaleString('fa-IR')} {l.unit}</td>
                    <td className="px-2 py-1 tabular-nums">{money(l.net)}</td>
                    <td className="px-2 py-1 tabular-nums">{money(l.vat_amount)}</td>
                    <td className="px-2 py-1">
                      <form id={mappingFormId} onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); saveLineCodes(l.line_type, l.item_id, l.unit, String(f.get('code') ?? ''), String(f.get('ucode') ?? '')); }}>
                        <div className="flex items-center gap-1">
                          <Input key={`${k}:${codes[k] ?? ''}`} name="code" defaultValue={codes[k] ?? ''} inputMode="numeric" dir="ltr" maxLength={13} className="h-8 w-40" aria-label="شناسه‌ی مالیاتی" />
                          {codes[k] && <Button type="button" variant="ghost" size="sm" title="حذف شناسه مالیاتی" aria-label={`حذف شناسه مالیاتی ${l.name}`} disabled={pending} iconStart={<Trash2 size={14} />} onClick={() => void deleteItemCode(l.line_type, l.item_id, l.name)} />}
                        </div>
                      </form>
                    </td>
                    <td className="px-2 py-1">
                      <div className="flex gap-1" title={`کد واحد «${l.unit}» در سامانه (جدول پیوست ۸ دستورالعمل صدور صورتحساب الکترونیکی)`}>
                        <Input form={mappingFormId} key={`${l.unit}:${resolveTaxUnitCode(unitCodes, l.line_type, l.item_id, l.unit)}`} name="ucode" defaultValue={resolveTaxUnitCode(unitCodes, l.line_type, l.item_id, l.unit)} inputMode="numeric" dir="ltr" maxLength={8} className="h-8 w-24" aria-label={`کد واحد ${l.unit}`} />
                        <Button form={mappingFormId} type="submit" variant="ghost" size="sm" disabled={pending}>ذخیره هر دو</Button>
                      </div>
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
