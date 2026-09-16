'use client';

import { useEffect, useState, useTransition } from 'react';
import { Plus, Trash2, GripVertical, Save, Check, MessageSquare, Sparkles, Printer, Wrench, Factory, Flag, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { listStagesAction, replaceStagesAction, applyStagePresetAction, stageBoardAction } from '@/features/stages/actions';
import { STAGE_COLOR } from '@/features/stages/components/StagePicker';
import { cn, toFa } from '@/lib/utils';
import type { OrderStage, OrderStageInput, StageColor } from '@/types/api';

type Row = OrderStageInput & { uid: string; open: boolean };
const uid = () => Math.random().toString(36).slice(2, 9);
const COLORS: StageColor[] = ['gray', 'blue', 'amber', 'purple', 'green', 'red'];
const PRESETS = [
  { key: 'print', title: 'چاپ و تبلیغات', desc: 'دریافت → طراحی → چاپ → لمینت → آماده', icon: Printer },
  { key: 'service', title: 'خدماتی / تعمیرگاه', desc: 'پذیرش → در حال انجام → آماده', icon: Wrench },
  { key: 'manufacturing', title: 'تولیدی', desc: 'برنامه‌ریزی → تولید → کنترل کیفیت → آماده', icon: Factory },
];

export function StagesSettingsClient({ tenantId }: { tenantId: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [board, setBoard] = useState<OrderStage[]>([]);
  const [loading, setLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const load = () => Promise.all([listStagesAction(tenantId), stageBoardAction(tenantId)]).then(([r, b]) => {
    if (r.status === 'success') setRows(r.data.map((s) => ({ uid: s.id, name: s.name, color: s.color, is_final: s.is_final, notify_sms: s.notify_sms, sms_text: s.sms_text, open: false })));
    if (b.status === 'success') setBoard(b.data);
    setLoading(false);
  });
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [tenantId]);

  const upd = (i: number, p: Partial<Row>) => { setRows((r) => r.map((x, k) => (k === i ? { ...x, ...p } : x))); setSaved(false); };
  const add = () => { setRows((r) => [...r, { uid: uid(), name: '', color: 'gray', is_final: false, notify_sms: false, sms_text: '', open: true }]); setSaved(false); };
  const del = (i: number) => { setRows((r) => r.filter((_, k) => k !== i)); setSaved(false); };
  const reorder = (targetUid: string) => {
    if (!dragId || dragId === targetUid) return;
    const from = rows.findIndex((r) => r.uid === dragId), to = rows.findIndex((r) => r.uid === targetUid);
    const next = [...rows]; const [m] = next.splice(from, 1); next.splice(to, 0, m);
    setRows(next); setDragId(null); setSaved(false);
  };

  const save = () => {
    setError(null);
    const clean = rows.filter((r) => r.name.trim());
    if (clean.length === 0) { setError('حداقل یک مرحله لازم است'); return; }
    startTransition(async () => {
      const r = await replaceStagesAction(tenantId, clean.map(({ name, color, is_final, notify_sms, sms_text }) => ({ name: name.trim(), color, is_final, notify_sms, sms_text })));
      if (r.status === 'success') { setSaved(true); await load(); } else setError(r.message);
    });
  };
  const applyPreset = (key: string) => {
    if (rows.some((r) => r.name) && !confirm('مراحل فعلی با قالب جایگزین شود؟ (سفارش‌های موجود حفظ می‌شوند)')) return;
    startTransition(async () => {
      const r = await applyStagePresetAction(tenantId, key);
      if (r.status === 'success') { setSaved(true); await load(); } else setError(r.message);
    });
  };

  if (loading) return <div className="py-12 text-center"><Loader2 className="mx-auto animate-spin text-[var(--text-tertiary)]" /></div>;

  return (
    <div className="space-y-6">
      {/* برد کاری */}
      {board.length > 0 && board.some((s) => (s.count ?? 0) > 0) && (
        <section className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-4">
          <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-3">کارهای در جریان</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
            {board.map((s) => { const c = STAGE_COLOR[s.color] ?? STAGE_COLOR.gray; return (
              <div key={s.id} className={cn('rounded-lg p-3', c.chip)}>
                <div className="text-2xl font-bold tabular-nums">{toFa(s.count ?? 0)}</div>
                <div className="text-xs truncate">{s.name}</div>
              </div>
            ); })}
          </div>
        </section>
      )}

      {/* قالب‌های آماده */}
      <section>
        <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-2 flex items-center gap-1.5"><Sparkles size={14} className="text-[var(--color-brand-600)]" /> شروع سریع با قالب آماده</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {PRESETS.map((p) => { const Icon = p.icon; return (
            <button key={p.key} type="button" onClick={() => applyPreset(p.key)} disabled={pending}
              className="text-start rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-3 hover:border-[var(--color-brand-600)] transition-colors disabled:opacity-60">
              <div className="flex items-center gap-2 mb-1"><span className="w-8 h-8 rounded-lg bg-[var(--bg-secondary)] flex items-center justify-center text-[var(--text-secondary)]"><Icon size={15} /></span><span className="text-sm font-semibold text-[var(--text-primary)]">{p.title}</span></div>
              <p className="text-[11px] text-[var(--text-tertiary)]">{p.desc}</p>
            </button>
          ); })}
        </div>
      </section>

      {/* ویرایش مراحل */}
      <section className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--border-primary)] flex items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">مراحل ({toFa(rows.length)})</h2>
          <Button variant="ghost" size="sm" iconStart={<Plus size={13} />} onClick={add}>افزودن مرحله</Button>
        </div>
        <ul className="divide-y divide-[var(--border-primary)]">
          {rows.length === 0 && <li className="p-8 text-center text-sm text-[var(--text-tertiary)]">مرحله‌ای تعریف نشده — از قالب آماده شروع کنید یا مرحله بسازید</li>}
          {rows.map((r, i) => { const c = STAGE_COLOR[r.color] ?? STAGE_COLOR.gray; return (
            <li key={r.uid} draggable onDragStart={() => setDragId(r.uid)} onDragEnd={() => setDragId(null)} onDragOver={(e) => e.preventDefault()} onDrop={() => reorder(r.uid)}
              className={cn('p-3', dragId === r.uid && 'opacity-50')}>
              <div className="flex items-center gap-2">
                <span className="cursor-grab text-[var(--text-tertiary)]"><GripVertical size={14} /></span>
                <span className={cn('w-3 h-3 rounded-full shrink-0', c.dot)} />
                <Input value={r.name} onChange={(e) => upd(i, { name: e.target.value })} placeholder="نام مرحله (مثلاً چاپ)" className="h-9 flex-1" />
                {r.is_final && <span className="hidden sm:inline-flex items-center gap-1 text-[10px] rounded-md bg-[var(--success)]/10 text-[var(--success)] px-1.5 py-0.5"><Flag size={10} /> پایانی</span>}
                {r.notify_sms && <span className="hidden sm:inline-flex items-center gap-1 text-[10px] rounded-md bg-[var(--info)]/10 text-[var(--info)] px-1.5 py-0.5"><MessageSquare size={10} /> پیامک</span>}
                <button type="button" onClick={() => upd(i, { open: !r.open })} className="p-1 text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">{r.open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</button>
                <button type="button" onClick={() => del(i)} className="p-1 text-[var(--danger)] hover:opacity-70"><Trash2 size={14} /></button>
              </div>
              {r.open && (
                <div className="mt-3 ps-9 space-y-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs text-[var(--text-secondary)]">رنگ:</span>
                    {COLORS.map((col) => <button key={col} type="button" aria-label={col} onClick={() => upd(i, { color: col })} className={cn('w-6 h-6 rounded-full border-2', STAGE_COLOR[col].dot, r.color === col ? 'border-[var(--text-primary)]' : 'border-transparent')} />)}
                    <label className="ms-4 flex items-center gap-1.5 text-xs text-[var(--text-secondary)] cursor-pointer"><input type="checkbox" checked={r.is_final} onChange={(e) => upd(i, { is_final: e.target.checked })} className="w-3.5 h-3.5" /> مرحله‌ی پایانی</label>
                  </div>
                  <div className="rounded-lg bg-[var(--bg-secondary)]/50 border border-[var(--border-primary)] p-3">
                    <label className="flex items-center gap-1.5 text-xs text-[var(--text-primary)] cursor-pointer mb-2"><input type="checkbox" checked={r.notify_sms} onChange={(e) => upd(i, { notify_sms: e.target.checked })} className="w-3.5 h-3.5" /><MessageSquare size={12} /> با ورود به این مرحله، پیامک به مشتری ارسال شود</label>
                    {r.notify_sms && (
                      <>
                        <textarea value={r.sms_text} onChange={(e) => upd(i, { sms_text: e.target.value })} rows={2} placeholder="سفارش {order} شما وارد مرحله‌ی «{stage}» شد. {shop}"
                          className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 py-2 text-sm focus:outline-none focus:border-[var(--color-brand-600)]" />
                        <p className="mt-1 text-[11px] text-[var(--text-tertiary)]">متغیرها: <code>{'{order}'}</code> شماره سفارش · <code>{'{name}'}</code> نام مشتری · <code>{'{stage}'}</code> نام مرحله · <code>{'{shop}'}</code> نام فروشگاه</p>
                      </>
                    )}
                  </div>
                </div>
              )}
            </li>
          ); })}
        </ul>
      </section>

      {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
      <div className="flex justify-end">
        <Button onClick={save} loading={pending} iconStart={saved ? <Check size={15} /> : <Save size={15} />}>{saved ? 'ذخیره شد' : 'ذخیره مراحل'}</Button>
      </div>
      <p className="text-xs text-[var(--text-tertiary)]">برای ارسال پیامک، در تنظیمات سرور <code>SMS_PROVIDER=smsir</code> و <code>SMS_LINE_NUMBER</code> (خط ارسال) تنظیم شود. بدون آن، تغییر مرحله ثبت می‌شود ولی پیامک نمی‌رود.</p>
    </div>
  );
}
