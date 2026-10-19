'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { AlertTriangle, Pencil, RotateCcw, Search, X } from 'lucide-react';
import { Alert, Badge, Button, FormField, Input } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { KolPicker, MoenPicker, useChartIndex } from './ChartPickers';
import { accessibleTafsilisAction } from '../actions/tafsili';
import {
  resetPostingOverrideAction,
  setPostingOverrideAction,
  type EffectivePostingLine,
} from '../actions/posting';
import type { AccountTreeNode, Tafsili } from '@/types/api';

const fa = (s: string | number) => String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
// جستجوی عنوان: یکسان‌سازی ی/ي، ک/ك و حذف نیم‌فاصله و فاصله‌ی اضافه
const norm = (s: string) => s.replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/\u200c/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * حساب‌های سند خودکار — تنظیم شرکت.
 *
 * قالب‌ها (کدام عملیات چه سندی بزند) سراسری‌اند و مدیر پلتفرم تعریفشان
 * می‌کند. هر شرکت فقط می‌تواند حساب هر ردیف را برای خودش عوض کند؛ «بازگشت
 * به پیش‌فرض» تنظیم شرکت را حذف می‌کند.
 */
export function PostingSettings({ tenantId, lines, canManage }: { tenantId: string; lines: EffectivePostingLine[]; canManage: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState<EffectivePostingLine | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [query, setQuery] = useState('');

  // جستجو بر اساس عنوان: عنوان نوع سند (کل گروه) یا عنوان ردیف (همان ردیف‌ها)
  const groups = useMemo(() => {
    const q = norm(query);
    const m = new Map<string, EffectivePostingLine[]>();
    for (const l of lines) {
      if (q && !norm(l.document_type_title).includes(q) && !norm(l.line_title).includes(q)) continue;
      m.set(l.document_type_id, [...(m.get(l.document_type_id) ?? []), l]);
    }
    return Array.from(m.values());
  }, [lines, query]);
  const missing = lines.filter((l) => l.missing).length;

  const reset = (l: EffectivePostingLine) =>
    start(async () => {
      if (!(await confirmAction(`حساب ردیف «${l.line_title}» به پیش‌فرض (${l.default_moen_code} ${l.default_moen_name}) برگردد؟`, { confirmLabel: 'بازگشت به پیش‌فرض' }))) return;
      const r = await resetPostingOverrideAction(tenantId, l.line_id);
      if (r.status === 'error') setError(r.message);
      else router.refresh();
    });

  if (lines.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[var(--border-primary)] p-10 text-center text-sm text-[var(--text-tertiary)]">
        هنوز قالب سند خودکار فعالی تعریف نشده است. با اتصال هر ماژول به حسابداری، ردیف‌هایش اینجا ظاهر می‌شود.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {error && <Alert variant="danger">{error}</Alert>}
      {missing > 0 && (
        <Alert variant="warning">
          {fa(missing)} ردیف حساب ندارد (حساب پیش‌فرضش در کدینگ این شرکت نیست). تا تنظیم نشود، ثبت خودکار سند آن عملیات انجام نمی‌شود.
        </Alert>
      )}
      <div className="relative max-w-md">
        <Search size={15} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="جستجو بر اساس عنوان سند یا ردیف…" className="ps-9" aria-label="جستجو بر اساس عنوان" />
      </div>
      {groups.length === 0 && (
        <div className="rounded-xl border border-dashed border-[var(--border-primary)] p-8 text-center text-sm text-[var(--text-tertiary)]">
          عنوانی با «{query}» پیدا نشد
        </div>
      )}
      {groups.map((g) => (
        <section key={g[0].document_type_id} className="overflow-hidden rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated,var(--bg-primary))]">
          <div className="flex items-baseline gap-3 border-b border-[var(--border-primary)] px-5 py-3">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">{g[0].document_type_title}</h2>
            <span className="font-mono text-xs text-[var(--text-tertiary)]" dir="ltr">{g[0].document_type_code}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]">
                <tr>{['ردیف', 'طرف', 'حساب پیش‌فرض', 'حساب این شرکت', ''].map((h) => <th key={h} className="px-4 py-2.5 text-start font-medium">{h}</th>)}</tr>
              </thead>
              <tbody>
                {g.map((l) => (
                  <tr key={l.line_id} className="border-t border-[var(--border-primary)]">
                    <td className="px-4 py-3 font-medium">{l.line_title}</td>
                    <td className="px-4 py-3"><Badge variant={l.posting_side === 'debit' ? 'info' : 'warning'}>{l.posting_side === 'debit' ? 'بدهکار' : 'بستانکار'}</Badge></td>
                    <td className="px-4 py-3 text-xs text-[var(--text-secondary)]">
                      {fa(l.default_moen_code)} {l.default_moen_name}
                      {l.default_tafsili_code && <span className="block text-[var(--text-tertiary)]">تفصیلی: {fa(l.default_tafsili_code)} {l.default_tafsili_name}</span>}
                    </td>
                    <td className="px-4 py-3">
                      {l.missing ? (
                        <span className="flex items-center gap-1.5 text-xs text-[var(--danger)]"><AlertTriangle size={14} /> تنظیم نشده</span>
                      ) : (
                        <span className="text-xs">
                          <b>{fa(l.effective_moen_code)}</b> {l.effective_moen_name}
                          {l.overridden ? <Badge variant="brand" className="ms-2">تنظیم شرکت</Badge> : <span className="ms-2 text-[var(--text-tertiary)]">(پیش‌فرض)</span>}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {canManage && (
                        <div className="flex justify-end gap-1">
                          <Button type="button" variant="ghost" size="sm" iconStart={<Pencil size={14} />} onClick={() => setEditing(l)}>تغییر</Button>
                          {l.overridden && (
                            <Button type="button" variant="ghost" size="sm" iconStart={<RotateCcw size={14} />} disabled={pending} onClick={() => reset(l)}>پیش‌فرض</Button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
      {editing && (
        <OverrideDialog
          tenantId={tenantId}
          line={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); router.refresh(); }}
        />
      )}
    </div>
  );
}

function OverrideDialog({ tenantId, line, onClose, onSaved }: {
  tenantId: string; line: EffectivePostingLine; onClose: () => void; onSaved: () => void;
}) {
  const chart = useChartIndex(tenantId);
  const [kolId, setKolId] = useState<string | null>(null);
  const [moen, setMoen] = useState<AccountTreeNode | null>(null);
  const [tafsilis, setTafsilis] = useState<Tafsili[]>([]);
  const [tafsiliId, setTafsiliId] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const needsTafsili = line.detail_source === 'fixed';

  // شروع از حساب مؤثر فعلی
  useEffect(() => {
    if (!chart.ready || !line.effective_moen_id || moen) return;
    const m = chart.byId(line.effective_moen_id);
    if (m) {
      setMoen(m);
      setKolId(m.parent_id ?? null);
    }
  }, [chart, line.effective_moen_id, moen]);

  // تفصیلی‌های مجاز معین انتخاب‌شده (فقط برای ردیف با تفصیلی ثابت)
  useEffect(() => {
    if (!needsTafsili || !moen) return;
    accessibleTafsilisAction(tenantId, moen.id).then((r) => {
      if (r.status !== 'success') return;
      setTafsilis(r.data);
      setTafsiliId((cur) => (r.data.some((t) => t.id === cur) ? cur : line.effective_tafsili_id && r.data.some((t) => t.id === line.effective_tafsili_id) ? line.effective_tafsili_id : ''));
    });
  }, [needsTafsili, moen, tenantId, line.effective_tafsili_id]);

  const save = () =>
    start(async () => {
      if (!moen) return setError('معین را انتخاب کنید');
      if (needsTafsili && !tafsiliId) return setError('این ردیف تفصیلی ثابت دارد؛ تفصیلی را انتخاب کنید');
      const r = await setPostingOverrideAction(tenantId, line.line_id, { moen_id: moen.id, tafsili_id: needsTafsili ? tafsiliId : null });
      if (r.status === 'error') setError(r.message);
      else onSaved();
    });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={onClose}>
      <div className="w-full max-w-lg rounded-xl border border-[var(--border-primary)] bg-[var(--bg-elevated)] shadow-xl" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="flex items-center justify-between border-b border-[var(--border-primary)] px-5 py-4">
          <h2 className="text-base font-semibold">حساب ردیف «{line.line_title}» — {line.document_type_title}</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"><X size={18} /></button>
        </div>
        <div className="space-y-4 p-5">
          {error && <Alert variant="danger">{error}</Alert>}
          <p className="text-xs text-[var(--text-tertiary)]">پیش‌فرض سامانه: {fa(line.default_moen_code)} {line.default_moen_name}</p>
          <FormField label="کل">
            <KolPicker
              index={chart}
              value={kolId}
              onChange={(k) => { setKolId(k); if (moen?.parent_id !== k) setMoen(null); }}
              onMoenShortcut={(m) => { setKolId(m.parent_id ?? null); setMoen(m); }}
            />
          </FormField>
          <FormField label="معین">
            <MoenPicker index={chart} kolId={kolId} value={moen?.id ?? null} onChange={setMoen} />
          </FormField>
          {needsTafsili && (
            <FormField label="تفصیلی" required hint="فقط تفصیلی‌های مجاز روی معین انتخاب‌شده">
              <select value={tafsiliId} onChange={(e) => setTafsiliId(e.target.value)} disabled={!moen}
                className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm disabled:opacity-50">
                <option value="">{moen ? '— انتخاب تفصیلی —' : 'ابتدا معین'}</option>
                {tafsilis.map((t) => <option key={t.id} value={t.id}>{fa(t.code)} {t.name}</option>)}
              </select>
            </FormField>
          )}
          <div className="flex justify-end gap-2 border-t border-[var(--border-primary)] pt-4">
            <Button type="button" variant="ghost" onClick={onClose}>انصراف</Button>
            <Button type="button" variant="primary" loading={pending} disabled={!moen} onClick={save}>ذخیره</Button>
          </div>
        </div>
      </div>
    </div>
  );
}
