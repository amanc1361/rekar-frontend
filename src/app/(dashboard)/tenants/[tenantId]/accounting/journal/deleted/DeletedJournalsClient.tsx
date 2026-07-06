'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Trash2, RotateCcw, ArrowRight, AlertCircle, Eye } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali, formatIsoDateTimeJalali } from '@/lib/utils/jalali';
import { restoreJournalAction } from '@/features/accounting/actions';
import type { DeletedListResult } from '@/features/accounting/api';

type Props = {
  tenantId: string;
  initial: DeletedListResult;
  fyFilter: string;
};

const STATUS_LABELS: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' }> = {
  draft:  { label: 'پیش‌نویس', variant: 'default' },
  temp:   { label: 'موقت', variant: 'warning' },
  final:  { label: 'دائم', variant: 'success' },
  voided: { label: 'لغوشده', variant: 'danger' },
};

export function DeletedJournalsClient({ tenantId, initial, fyFilter }: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initial.items);
  const [total, setTotal] = useState(initial.total);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [restoredMsg, setRestoredMsg] = useState<string | null>(null);

  const handleRestore = async (entryId: string, docNum: number) => {
    if (!await confirmAction(`سند #${docNum} بازیابی شود؟`)) return;
    setError(null);
    setRestoredMsg(null);
    startTransition(async () => {
      const r = await restoreJournalAction(tenantId, entryId);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setRestoredMsg(`سند #${toFa(docNum)} با موفقیت بازیابی شد`);
      setItems((cur) => cur.filter((x) => x.id !== entryId));
      setTotal((t) => Math.max(0, t - 1));
      router.refresh();
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            اسناد حذف‌شده
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            سندهایی که به‌صورت نرم حذف شده‌اند و قابل بازیابی هستند
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/accounting/journal`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>
            بازگشت به اسناد
          </Button>
        </Link>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {restoredMsg && (
        <Alert variant="success">
          <div className="flex items-center gap-2">
            <RotateCcw size={16} />
            {restoredMsg}
          </div>
        </Alert>
      )}

      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle size={16} className="text-[var(--info,#1e40af)]" />
            <span className="text-[var(--text-secondary)]">
              تعداد کل اسناد حذف‌شده: <span className="font-semibold tabular-nums">{toFa(total)}</span>
            </span>
          </div>
        </CardContent>
      </Card>

      {items.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Trash2 size={36} className="mx-auto text-[var(--text-tertiary)] mb-3" />
            <h3 className="font-semibold text-[var(--text-primary)] mb-1">سند حذف‌شده‌ای وجود ندارد</h3>
            <p className="text-sm text-[var(--text-secondary)]">
              همه اسناد فعلی فعال هستند. سندهای حذف نرم در این صفحه نمایش داده می‌شوند.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="px-3 py-2 text-start w-20">شماره</th>
                  <th className="px-3 py-2 text-start">شرح</th>
                  <th className="px-3 py-2 text-start w-28">تاریخ</th>
                  <th className="px-3 py-2 text-start w-24">وضعیت</th>
                  <th className="px-3 py-2 text-end w-32">مبلغ</th>
                  <th className="px-3 py-2 text-start">دلیل حذف</th>
                  <th className="px-3 py-2 text-end w-32"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((e) => {
                  const s = STATUS_LABELS[e.status] || STATUS_LABELS.draft;
                  return (
                    <tr key={e.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/50">
                      <td className="px-3 py-2.5 font-mono tabular-nums">
                        #{toFa(e.document_number)}
                        {e.journal_number != null && (
                          <span className="block text-xs text-[var(--text-tertiary)]">
                            روزنامه: {toFa(e.journal_number)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="text-[var(--text-primary)] line-clamp-1">{e.description || '—'}</div>
                        {e.reference_number && (
                          <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
                            عطف: {e.reference_number}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-xs tabular-nums" dir="ltr">
                        {formatIsoJalali(e.entry_date)}
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge variant={s.variant}>{s.label}</Badge>
                      </td>
                      <td className="px-3 py-2.5 text-end tabular-nums">
                        {formatNumber(e.total_debit)}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-[var(--text-secondary)] max-w-xs">
                        <div className="line-clamp-2">{e.delete_reason || '—'}</div>
                        {e.deleted_at && (
                          <div className="text-[var(--text-tertiary)] mt-0.5" dir="ltr">
                            {formatIsoDateTimeJalali(e.deleted_at)}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-end gap-1">
                          <Link href={`/tenants/${tenantId}/accounting/journal/${e.id}`} target="_blank">
                            <Button variant="ghost" size="sm" iconStart={<Eye size={13} />} title="مشاهده">
                              مشاهده
                            </Button>
                          </Link>
                          <Button
                            variant="outline"
                            size="sm"
                            iconStart={<RotateCcw size={13} />}
                            onClick={() => handleRestore(e.id, e.document_number)}
                            disabled={pending}
                            title="بازیابی"
                          >
                            بازیابی
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
