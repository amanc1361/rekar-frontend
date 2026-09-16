'use client';

import { useEffect, useState, useTransition } from 'react';
import { Check, ChevronDown, Clock, MessageSquare, Loader2 } from 'lucide-react';
import {
  listStagesAction, changeOrderStageAction, changeDocStageAction,
  orderStageHistoryAction, docStageHistoryAction,
} from '@/features/stages/actions';
import { cn, formatDateTime, toFa } from '@/lib/utils';
import type { OrderStage, StageHistoryEntry, StageColor } from '@/types/api';

type Props = {
  tenantId: string;
  refType: 'customer_order' | 'sales_document';
  refId: string;
  currentStageId?: string | null;
  compact?: boolean;
};

export const STAGE_COLOR: Record<StageColor, { dot: string; chip: string; active: string }> = {
  gray:   { dot: 'bg-[var(--text-tertiary)]', chip: 'bg-[var(--bg-secondary)] text-[var(--text-secondary)]', active: 'bg-[var(--text-secondary)] text-white' },
  blue:   { dot: 'bg-[var(--info)]',          chip: 'bg-[var(--info)]/10 text-[var(--info)]',                 active: 'bg-[var(--info)] text-white' },
  amber:  { dot: 'bg-[var(--warning)]',       chip: 'bg-[var(--warning)]/10 text-[var(--warning)]',           active: 'bg-[var(--warning)] text-white' },
  green:  { dot: 'bg-[var(--success)]',       chip: 'bg-[var(--success)]/10 text-[var(--success)]',           active: 'bg-[var(--success)] text-white' },
  red:    { dot: 'bg-[var(--danger)]',        chip: 'bg-[var(--danger)]/10 text-[var(--danger)]',             active: 'bg-[var(--danger)] text-white' },
  purple: { dot: 'bg-[var(--color-brand-600)]', chip: 'bg-[var(--color-brand-500)]/10 text-[var(--color-brand-600)]', active: 'bg-[var(--color-brand-600)] text-white' },
};

/**
 * StagePicker — نوار مراحل کار (طراحی → چاپ → لمینت → آماده) روی سفارش/فاکتور.
 * کلیک روی هر مرحله = تغییر مرحله + (در صورت تنظیم) پیامک به مشتری + ثبت تاریخچه.
 * ریسپانسیو: در موبایل افقی اسکرول می‌شود.
 */
export function StagePicker({ tenantId, refType, refId, currentStageId, compact }: Props) {
  const [stages, setStages] = useState<OrderStage[]>([]);
  const [current, setCurrent] = useState<string | null>(currentStageId ?? null);
  const [history, setHistory] = useState<StageHistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    listStagesAction(tenantId).then((r) => { if (r.status === 'success') setStages(r.data); });
    (refType === 'customer_order' ? orderStageHistoryAction : docStageHistoryAction)(tenantId, refId)
      .then((r) => { if (r.status === 'success') setHistory(r.data); });
  }, [tenantId, refType, refId]);

  if (stages.length === 0) return null;

  const change = (stageId: string) => {
    if (stageId === current || pending) return;
    setMsg(null);
    startTransition(async () => {
      const fn = refType === 'customer_order' ? changeOrderStageAction : changeDocStageAction;
      const r = await fn(tenantId, refId, { stage_id: stageId });
      if (r.status === 'success') {
        setCurrent(stageId);
        const st = stages.find((s) => s.id === stageId);
        setHistory((h) => [{ id: Math.random().toString(36).slice(2), stage_id: stageId, stage_name: st?.name ?? '', note: '', sms_sent: r.data.sms_sent, changed_at: new Date().toISOString() }, ...h]);
        if (r.data.sms_sent) setMsg('پیامک به مشتری ارسال شد');
        else if (r.data.sms_error) setMsg(`مرحله تغییر کرد؛ پیامک ارسال نشد: ${r.data.sms_error}`);
      } else setMsg(r.message);
    });
  };

  const curIdx = stages.findIndex((s) => s.id === current);

  return (
    <div className={cn('rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)]', compact ? 'p-3' : 'p-4')}>
      <div className="flex items-center justify-between gap-2 mb-3">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
          <Clock size={15} className="text-[var(--color-brand-600)]" /> مرحله‌ی کار
          {pending && <Loader2 size={13} className="animate-spin text-[var(--text-tertiary)]" />}
        </h3>
        {history.length > 0 && (
          <button type="button" onClick={() => setShowHistory((v) => !v)} className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] inline-flex items-center gap-1">
            تاریخچه ({toFa(history.length)}) <ChevronDown size={12} className={cn('transition-transform', showHistory && 'rotate-180')} />
          </button>
        )}
      </div>

      {/* نوار مراحل */}
      <ol className="flex items-stretch gap-1 overflow-x-auto pb-1 -mx-1 px-1" role="radiogroup" aria-label="مرحله">
        {stages.map((s, i) => {
          const c = STAGE_COLOR[s.color] ?? STAGE_COLOR.gray;
          const isCur = s.id === current;
          const done = curIdx >= 0 && i < curIdx;
          return (
            <li key={s.id} className="flex-1 min-w-[6.5rem]">
              <button type="button" role="radio" aria-checked={isCur} disabled={pending} onClick={() => change(s.id)}
                className={cn('w-full h-full rounded-lg border px-2.5 py-2 text-start transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-500)]',
                  isCur ? cn('border-transparent', c.active) : done ? 'border-[var(--border-primary)] bg-[var(--bg-secondary)] text-[var(--text-secondary)]' : 'border-[var(--border-primary)] text-[var(--text-secondary)] hover:border-[var(--text-tertiary)]')}>
                <span className="flex items-center gap-1.5 text-xs font-medium">
                  {isCur ? <Check size={12} /> : done ? <Check size={12} className="opacity-50" /> : <span className={cn('w-2 h-2 rounded-full', c.dot)} />}
                  <span className="truncate">{s.name}</span>
                </span>
                {s.notify_sms && <span className={cn('mt-1 flex items-center gap-1 text-[10px]', isCur ? 'text-white/80' : 'text-[var(--text-tertiary)]')}><MessageSquare size={10} /> پیامک</span>}
              </button>
            </li>
          );
        })}
      </ol>

      {msg && <p className="mt-2 text-xs text-[var(--text-secondary)]">{msg}</p>}

      {showHistory && history.length > 0 && (
        <ul className="mt-3 border-t border-[var(--border-primary)] pt-3 space-y-1.5">
          {history.map((h) => (
            <li key={h.id} className="flex items-center gap-2 text-xs">
              <span className="text-[var(--text-tertiary)] tabular-nums shrink-0">{formatDateTime(h.changed_at)}</span>
              <span className="text-[var(--text-primary)]">{h.stage_name || '— بدون مرحله —'}</span>
              {h.sms_sent && <span className="inline-flex items-center gap-0.5 text-[var(--success)]"><MessageSquare size={10} /> پیامک</span>}
              {h.note && <span className="text-[var(--text-tertiary)]">· {h.note}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
