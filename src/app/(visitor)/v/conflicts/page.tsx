'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight, AlertTriangle, Trash2, RefreshCw, CheckCircle, AlertCircle,
} from 'lucide-react';
import { VisitorAuthGuard } from '@/features/visitor/components/VisitorAuthGuard';
import { getDB, type OutboxItem, type OutboxOpType } from '@/features/visitor/lib/db';
import { syncOutbox } from '@/features/visitor/lib/offlineRepo';
import { formatIsoJalali, toPersianDigits } from '@/lib/utils/jalali';
import { toFa, cn } from '@/lib/utils';

const OP_LABELS: Record<OutboxOpType, string> = {
  create_customer: 'ساخت مشتری',
  create_visit: 'ثبت ویزیت',
  create_document: 'ثبت فاکتور',
};

export default function VisitorConflictsPage() {
  return (
    <VisitorAuthGuard>
      {() => <ConflictsList />}
    </VisitorAuthGuard>
  );
}

function ConflictsList() {
  const router = useRouter();
  const [items, setItems] = useState<OutboxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const refresh = async () => {
    setLoading(true);
    try {
      const db = getDB();
      // فقط آیتم‌هایی که حداقل یک‌بار شکست خوردند
      const all = await db.outbox.orderBy('created_at').toArray();
      setItems(all);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const handleRetryAll = async () => {
    setSyncing(true);
    setMessage(null);
    try {
      const result = await syncOutbox();
      await refresh();
      if (result.failed === 0 && result.succeeded > 0) {
        setMessage({
          type: 'success',
          text: `${toFa(result.succeeded)} آیتم همگام‌سازی شد`,
        });
      } else if (result.failed > 0) {
        setMessage({
          type: 'error',
          text: `${toFa(result.failed)} آیتم ناموفق بود — جزئیات را در پایین ببینید`,
        });
      } else {
        setMessage({ type: 'success', text: 'همه چیز همگام بود' });
      }
    } finally {
      setSyncing(false);
    }
  };

  const handleDiscard = async (id: number) => {
    if (!await confirmAction('این آیتم برای همیشه حذف می‌شود. ادامه؟')) return;
    const db = getDB();
    await db.outbox.delete(id);
    await refresh();
  };

  const failed = items.filter((i) => i.attempts > 0);
  const pending = items.filter((i) => i.attempts === 0);

  return (
    <div className="min-h-dvh pb-8">
      <header className="bg-[var(--primary)] text-white px-5 py-4 flex items-center gap-3">
        <button onClick={() => router.back()} className="p-1 -ms-1">
          <ArrowRight size={20} />
        </button>
        <div className="flex-1">
          <h1 className="text-lg font-bold">مدیریت همگام‌سازی</h1>
          <div className="text-xs opacity-80 mt-0.5">
            {toFa(items.length)} آیتم در صف
          </div>
        </div>
      </header>

      <div className="px-5 py-4 space-y-4">
        {message && (
          <div
            className={cn(
              'flex items-start gap-2 p-3 rounded-lg text-sm',
              message.type === 'success'
                ? 'bg-[var(--success-bg,#dcfce7)] text-[var(--success,#15803d)]'
                : 'bg-[var(--danger-bg,#fee)] text-[var(--danger,#b91c1c)]',
            )}
          >
            {message.type === 'success' ? <CheckCircle size={14} /> : <AlertCircle size={14} />}
            <span>{message.text}</span>
          </div>
        )}

        {/* Retry all button */}
        {items.length > 0 && (
          <button
            onClick={handleRetryAll}
            disabled={syncing}
            className="w-full h-12 rounded-lg bg-[var(--primary)] text-white font-medium flex items-center justify-center gap-2 disabled:opacity-50 active:scale-95"
          >
            <RefreshCw size={16} className={syncing ? 'animate-spin' : ''} />
            {syncing ? 'در حال همگام‌سازی...' : `همگام‌سازی همه (${toFa(items.length)} آیتم)`}
          </button>
        )}

        {loading ? (
          <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
            در حال بارگذاری...
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 text-center">
            <CheckCircle size={48} className="mx-auto text-[var(--success,#15803d)] mb-3 opacity-50" />
            <div className="text-sm font-medium">همه چیز همگام است</div>
            <div className="text-xs text-[var(--text-tertiary)] mt-1">
              هیچ آیتم منتظری وجود ندارد
            </div>
          </div>
        ) : (
          <>
            {/* Pending (never attempted) */}
            {pending.length > 0 && (
              <Section title="در انتظار اولین تلاش" count={pending.length}>
                {pending.map((item) => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    onDiscard={() => item.id && handleDiscard(item.id)}
                  />
                ))}
              </Section>
            )}

            {/* Failed */}
            {failed.length > 0 && (
              <Section title="ناموفق" count={failed.length} variant="warning">
                {failed.map((item) => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    onDiscard={() => item.id && handleDiscard(item.id)}
                  />
                ))}
              </Section>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Section({
  title, count, variant = 'default', children,
}: {
  title: string;
  count: number;
  variant?: 'default' | 'warning';
  children: React.ReactNode;
}) {
  return (
    <div className="bg-[var(--bg-primary)] rounded-xl border border-[var(--border-primary)] overflow-hidden">
      <div
        className={cn(
          'px-4 py-2 flex items-center justify-between border-b border-[var(--border-primary)]',
          variant === 'warning' && 'bg-[var(--warning-bg,#fef3c7)]/40',
        )}
      >
        <div className="flex items-center gap-2 text-sm font-semibold">
          {variant === 'warning' && (
            <AlertTriangle size={14} className="text-[var(--warning,#b45309)]" />
          )}
          {title}
        </div>
        <span className="text-xs tabular-nums text-[var(--text-tertiary)]">
          {toFa(count)}
        </span>
      </div>
      <div className="divide-y divide-[var(--border-primary)]">{children}</div>
    </div>
  );
}

function ItemRow({
  item, onDiscard,
}: {
  item: OutboxItem;
  onDiscard: () => void;
}) {
  const label = OP_LABELS[item.op_type] ?? item.op_type;
  const payloadName = (item.payload as { name?: string; customer_name?: string })?.name
    ?? (item.payload as { customer_name?: string })?.customer_name
    ?? '';

  return (
    <div className="px-4 py-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium">{label}</div>
          {payloadName && (
            <div className="text-xs text-[var(--text-tertiary)] mt-0.5 truncate">
              {payloadName}
            </div>
          )}
          <div className="text-xs text-[var(--text-tertiary)] mt-1 flex items-center gap-2 tabular-nums" dir="ltr">
            <span>
              {formatIsoJalali(new Date(item.created_at).toISOString().slice(0, 10))}
              {' '}
              {toPersianDigits(
                new Date(item.created_at).toTimeString().slice(0, 5),
              )}
            </span>
            {item.attempts > 0 && (
              <span>· {toFa(item.attempts)} تلاش</span>
            )}
          </div>
          {item.last_error && (
            <div className="text-xs text-[var(--danger,#b91c1c)] mt-1 line-clamp-2">
              {item.last_error}
            </div>
          )}
        </div>
        <button
          onClick={onDiscard}
          className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--danger,#b91c1c)]"
          title="حذف از صف"
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}
