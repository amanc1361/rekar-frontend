'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { CheckCircle2, Download, PlayCircle, Plus, Search, Trash2, X } from 'lucide-react';
import { Alert, Button } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { VariantPicker } from '@/features/inventory/components/VariantPicker';
import type { VariantInfo } from '@/features/inventory/catalog/types';
import {
  addCountLinesAction, cancelCountAction, countLinesAction, deleteCountAction, finalizeCountAction, getCountAction,
  lineByBarcodeAction, loadWarehouseProductsAction, removeCountLineAction, setLineCountAction, startCountAction,
} from './actions';
import { CountGrid } from './CountGrid';
import { TrackingPanel } from './TrackingPanel';
import type { CountLine, LineFilter, StockCount } from './types';
import { FILTER_LABEL, STATUS_LABEL } from './types';

const fmt = (s: string | number | null | undefined) => (s === null || s === undefined || s === '' ? '—' : Number(s).toLocaleString('fa-IR', { maximumFractionDigits: 4 }));
const PER_PAGE = 100;

/** انبارگردانی: پیش‌نویس ← شروع ← شمارش ← نهایی‌سازی. backend منبع حقیقت است. */
export function StockCountDetail({ tenantId, initial }: { tenantId: string; initial: StockCount }) {
  const router = useRouter();
  const [count, setCount] = useState(initial);
  const [lines, setLines] = useState<CountLine[]>([]);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState<LineFilter>('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [tracking, setTracking] = useState<CountLine | null>(null);
  const [adding, setAdding] = useState<VariantInfo | null>(null);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [pending, start] = useTransition();
  const base = `/tenants/${tenantId}/inventory`;
  const mode = count.status === 'draft' ? 'draft' : count.status === 'counting' ? 'counting' : 'readonly';

  const reloadCount = useCallback(async () => {
    const r = await getCountAction(tenantId, count.id);
    if (r.status === 'success') setCount(r.data);
  }, [tenantId, count.id]);
  const reloadLines = useCallback(async () => {
    const r = await countLinesAction(tenantId, count.id, { status: filter, q, page, per_page: PER_PAGE });
    if (r.status === 'success') { setLines(r.data.items); setTotal(r.data.total); }
    else setMsg({ kind: 'err', text: r.message });
  }, [tenantId, count.id, filter, q, page]);
  useEffect(() => { void reloadLines(); }, [reloadLines]);

  const act = (fn: () => Promise<{ status: string; message?: string }>, ok?: string, after?: () => void) => start(async () => {
    setMsg(null);
    const r = await fn();
    if (r.status === 'error') return setMsg({ kind: 'err', text: r.message ?? 'خطا' });
    if (ok) setMsg({ kind: 'ok', text: ok });
    after?.();
    await Promise.all([reloadCount(), reloadLines()]);
  });

  // جست‌وجو: Enter روی بارکد ← پیدا کردن ردیف همان کالا
  const onSearchEnter = () => start(async () => {
    const code = q.trim();
    if (!code) return;
    const r = await lineByBarcodeAction(tenantId, count.id, code);
    if (r.status === 'success') {
      setFilter('all');
      setPage(1);
      setQ(r.data.line.product_code);
    }
  });

  const finalize = async () => {
    const fresh = await getCountAction(tenantId, count.id);
    if (fresh.status === 'error') return setMsg({ kind: 'err', text: fresh.message });
    const sm = fresh.data.summary!;
    const lines = [
      `${fmt(sm.counted_lines)} ردیف شمارش‌شده`,
      `${fmt(sm.shortage_lines)} کسری (جمع ${fmt(sm.total_shortage_quantity)}) — ${sm.shortage_lines ? 'حواله‌ی کسری انبار ساخته می‌شود' : 'بدون حواله'}`,
      `${fmt(sm.surplus_lines)} فزونی (جمع ${fmt(sm.total_surplus_quantity)}) — ${sm.surplus_lines ? 'رسید فزونی انبار ساخته می‌شود' : 'بدون رسید'}`,
      sm.uncounted_lines ? `⚠ ${fmt(sm.uncounted_lines)} ردیف هنوز شمارش نشده؛ نهایی‌سازی ممکن نیست.` : 'پس از نهایی‌سازی، انبار آزاد می‌شود و اصلاح فقط با سند اصلاحی ممکن است.',
    ];
    if (!await confirmAction(`نهایی‌سازی انبارگردانی ${count.count_number}\n\n${lines.join('\n')}`, { confirmLabel: 'نهایی‌سازی' })) return;
    act(() => finalizeCountAction(tenantId, count.id), 'انبارگردانی نهایی شد');
  };

  const sm = count.summary;
  const badge = { draft: 'bg-[var(--warning)]/15 text-[var(--warning)]', counting: 'bg-[var(--color-brand-500)]/15 text-[var(--color-brand-600)]',
    finalized: 'bg-[var(--success)]/15 text-[var(--success)]', cancelled: 'bg-[var(--danger)]/15 text-[var(--danger)]' }[count.status];
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[var(--border-primary)] p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold">انبارگردانی {fmt(count.count_number)}{count.title && ` — ${count.title}`}</h1>
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge}`}>{STATUS_LABEL[count.status]}</span>
          </div>
          <p className="text-sm text-[var(--text-secondary)]">
            انبار {count.warehouse_name}
            {count.snapshot_at && <> — snapshot موجودی: {new Date(count.snapshot_at).toLocaleString('fa-IR')}</>}
          </p>
          {count.status === 'counting' && <p className="text-xs text-[var(--warning)]">انبار تا نهایی‌سازی یا لغو برای ورود و خروج قفل است.</p>}
          {count.status === 'finalized' && (
            <p className="flex gap-3 text-sm">
              {count.shortage_issue_transaction_id && <Link className="underline" href={`${base}/documents/${count.shortage_issue_transaction_id}`}>حواله‌ی کسری</Link>}
              {count.surplus_receipt_transaction_id && <Link className="underline" href={`${base}/documents/${count.surplus_receipt_transaction_id}`}>رسید فزونی</Link>}
              {!count.shortage_issue_transaction_id && !count.surplus_receipt_transaction_id && <span className="text-[var(--text-tertiary)]">بدون مغایرت؛ سندی ساخته نشد.</span>}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {count.status === 'draft' && (
            <>
              <Button type="button" variant="secondary" iconStart={<Download size={14} />} disabled={pending}
                onClick={() => act(async () => { const r = await loadWarehouseProductsAction(tenantId, count.id); return r.status === 'success' ? { status: 'success', message: '' } : r; }, 'کالاهای انبار اضافه شد')}>
                افزودن کالاهای موجود در انبار
              </Button>
              <Button type="button" variant="primary" iconStart={<PlayCircle size={14} />} disabled={pending}
                onClick={async () => (await confirmAction('با شروع، موجودی سیستم ثبت (snapshot) و انبار برای ورود و خروج قفل می‌شود. ادامه می‌دهید؟'))
                  && act(() => startCountAction(tenantId, count.id), 'شمارش شروع شد')}>
                شروع شمارش
              </Button>
              <Button type="button" variant="ghost" iconStart={<Trash2 size={14} />} disabled={pending}
                onClick={async () => (await confirmAction('این پیش‌نویس حذف شود؟', { danger: true }))
                  && act(() => deleteCountAction(tenantId, count.id), undefined, () => router.push(`${base}/stock-counts`))}>
                حذف
              </Button>
            </>
          )}
          {count.status === 'counting' && (
            <Button type="button" variant="primary" iconStart={<CheckCircle2 size={14} />} disabled={pending} onClick={finalize}>نهایی‌سازی</Button>
          )}
          {(count.status === 'draft' || count.status === 'counting') && (
            <Button type="button" variant="ghost" iconStart={<X size={14} />} disabled={pending}
              onClick={async () => (await confirmAction('انبارگردانی لغو شود؟ هیچ اصلاح موجودی انجام نمی‌شود و انبار آزاد می‌شود.', { danger: true }))
                && act(() => cancelCountAction(tenantId, count.id), 'لغو شد')}>
              لغو
            </Button>
          )}
        </div>
      </section>

      {msg && <Alert variant={msg.kind === 'ok' ? 'success' : 'danger'}>{msg.text}</Alert>}

      {sm && (
        <section className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
          {[
            ['کل ردیف‌ها', sm.total_lines], ['شمارش‌شده', sm.counted_lines], ['شمارش‌نشده', sm.uncounted_lines],
            ['ردیف کسری', sm.shortage_lines], ['ردیف فزونی', sm.surplus_lines],
            ['جمع کسری', sm.total_shortage_quantity], ['جمع فزونی', sm.total_surplus_quantity],
          ].map(([label, v]) => (
            <div key={label as string} className="rounded-lg border border-[var(--border-primary)] px-3 py-2">
              <div className="text-xs text-[var(--text-tertiary)]">{label}</div>
              <div className="text-lg font-bold tabular-nums">{fmt(v as string | number)}</div>
            </div>
          ))}
        </section>
      )}

      {(count.status === 'draft' || count.status === 'counting') && (
        <section className="flex flex-wrap items-end gap-2 rounded-lg bg-[var(--bg-secondary)] p-3">
          <div className="min-w-[18rem] flex-1">
            <VariantPicker tenantId={tenantId} value={adding} onChange={setAdding} />
          </div>
          <Button type="button" variant="secondary" iconStart={<Plus size={14} />} disabled={!adding || pending}
            onClick={() => adding && act(async () => { const r = await addCountLinesAction(tenantId, count.id, [adding.variant_id]); return r.status === 'success' ? { status: 'success' } : r; },
              'کالا اضافه شد', () => setAdding(null))}>
            افزودن کالا
          </Button>
          <span className="text-xs text-[var(--text-tertiary)]">کالای بدون موجودی سیستم هم اضافه می‌شود (مثلاً کالای یافت‌شده در شمارش).</span>
        </section>
      )}

      <section className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[16rem] flex-1">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <input className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] ps-9 pe-3 text-sm"
            placeholder="جست‌وجوی کد، نام یا بارکد (Enter برای بارکد)" value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); onSearchEnter(); } }} />
        </div>
        <div className="inline-flex flex-wrap gap-1 rounded-md bg-[var(--bg-secondary)] p-1">
          {(Object.keys(FILTER_LABEL) as LineFilter[]).map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => { setFilter(f); setPage(1); }}
              className={`h-8 rounded px-3 text-xs ${filter === f ? 'bg-[var(--bg-primary)] font-medium shadow-sm' : 'text-[var(--text-secondary)]'}`}>
              {FILTER_LABEL[f]}
            </button>
          ))}
        </div>
      </section>

      <CountGrid
        lines={lines}
        mode={mode}
        onSave={async (line, qty, unitId) => {
          const r = await setLineCountAction(tenantId, count.id, line.id, qty, unitId, line.version);
          return r.status === 'success' ? { ok: true, line: r.data } : { ok: false, message: r.message };
        }}
        onLineUpdated={() => { void reloadCount(); }}
        onRemove={(l) => act(() => removeCountLineAction(tenantId, count.id, l.id))}
        onTracking={(l) => setTracking(l)}
      />
      {pages > 1 && (
        <div className="flex items-center justify-center gap-3 text-sm">
          <Button type="button" variant="ghost" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>قبلی</Button>
          <span>{fmt(page)} از {fmt(pages)} ({fmt(total)} ردیف)</span>
          <Button type="button" variant="ghost" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>بعدی</Button>
        </div>
      )}

      {tracking && (
        <TrackingPanel tenantId={tenantId} countId={count.id} line={tracking} readOnly={mode !== 'counting'}
          onClose={() => setTracking(null)} onSaved={() => { setTracking(null); void reloadLines(); void reloadCount(); }} />
      )}
    </div>
  );
}
