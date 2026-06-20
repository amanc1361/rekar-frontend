'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCheck, X, Save } from 'lucide-react';
import { Alert, Button, Card, CardContent } from '@/components/ui';
import { bulkPromoteJournalsAction } from '@/features/accounting/actions/journal';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import type { BulkPromoteResult } from '@/features/accounting/api';
import { toEn } from '@/lib/utils';
import type { FiscalYearAccounting } from '@/types/api';

type Props = {
  tenantId: string;
  fiscalYears: FiscalYearAccounting[];
};

export function BulkPromoteButton({ tenantId, fiscalYears }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant="ghost" size="sm" iconStart={<CheckCheck size={14} />} onClick={() => setOpen(true)}>
        تبدیل گروهی وضعیت
      </Button>
      {open && <BulkPromoteDialog tenantId={tenantId} fiscalYears={fiscalYears} onClose={() => setOpen(false)} />}
    </>
  );
}

function BulkPromoteDialog({
  tenantId, fiscalYears, onClose,
}: Props & { onClose: () => void }) {
  const router = useRouter();
  const activeFy = fiscalYears.find((f) => f.status === 'open') ?? fiscalYears[0];
  const [fyId, setFyId] = useState(activeFy?.id ?? '');
  const [target, setTarget] = useState<'temp' | 'final'>('final');
  const [filterMode, setFilterMode] = useState<'all' | 'number' | 'date'>('all');
  const [fromNumber, setFromNumber] = useState('');
  const [toNumber, setToNumber] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [result, setResult] = useState<BulkPromoteResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () => {
    setError(null);
    setResult(null);
    if (!fyId) { setError('سال مالی را انتخاب کنید'); return; }

    const params: Parameters<typeof bulkPromoteJournalsAction>[1] = {
      fiscal_year_id: fyId,
      target,
    };
    if (filterMode === 'number') {
      if (fromNumber) params.from_number = Number(toEn(fromNumber));
      if (toNumber) params.to_number = Number(toEn(toNumber));
    } else if (filterMode === 'date') {
      if (fromDate) params.from_date = fromDate;
      if (toDate) params.to_date = toDate;
    }

    startTransition(async () => {
      const r = await bulkPromoteJournalsAction(tenantId, params);
      if (r.status === 'error') { setError(r.message); return; }
      setResult(r.data);
      router.refresh();
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto" onClick={(e: React.MouseEvent) => e.stopPropagation()}>
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
              <CheckCheck size={18} /> تبدیل گروهی وضعیت اسناد
            </h2>
            <button onClick={onClose} className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
              <X size={18} />
            </button>
          </div>

          <p className="text-sm text-[var(--text-secondary)]">
            اسناد پیش‌نویس را در محدوده‌ی انتخابی، به‌صورت یکجا به وضعیت موقت یا نهایی تبدیل کنید.
          </p>

          {/* سال مالی */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">سال مالی</label>
            <select
              value={fyId}
              onChange={(e) => setFyId(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            >
              {fiscalYears.map((fy) => (
                <option key={fy.id} value={fy.id}>{fy.name}</option>
              ))}
            </select>
          </div>

          {/* مقصد */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">تبدیل به</label>
            <div className="flex gap-2">
              {([
                { v: 'temp', label: 'موقت' },
                { v: 'final', label: 'نهایی (قطعی)' },
              ] as const).map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => setTarget(opt.v)}
                  className={`flex-1 px-3 py-2 rounded-lg text-sm border transition ${
                    target === opt.v
                      ? 'bg-[var(--accent)] text-[var(--text-on-brand)] border-transparent font-medium'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* محدوده */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium">کدام اسناد؟</label>
            <div className="flex gap-2">
              {([
                { v: 'all', label: 'همه‌ی پیش‌نویس‌ها' },
                { v: 'number', label: 'بازه‌ی شماره' },
                { v: 'date', label: 'بازه‌ی تاریخ' },
              ] as const).map((opt) => (
                <button
                  key={opt.v}
                  type="button"
                  onClick={() => setFilterMode(opt.v)}
                  className={`flex-1 px-2.5 py-1.5 rounded-lg text-xs border transition ${
                    filterMode === opt.v
                      ? 'bg-[var(--accent)] text-[var(--text-on-brand)] border-transparent font-medium'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {filterMode === 'number' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-[var(--text-secondary)]">از شماره سند</label>
                <input
                  value={fromNumber}
                  onChange={(e) => setFromNumber(e.target.value)}
                  inputMode="numeric"
                  placeholder="مثلاً ۱"
                  className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-[var(--text-secondary)]">تا شماره سند</label>
                <input
                  value={toNumber}
                  onChange={(e) => setToNumber(e.target.value)}
                  inputMode="numeric"
                  placeholder="مثلاً ۱۰۰"
                  className="w-full rounded-lg border border-[var(--border-primary)] bg-[var(--bg-elevated)] px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>
          )}

          {filterMode === 'date' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs text-[var(--text-secondary)]">از تاریخ</label>
                <JalaliDateInput value={fromDate} onChange={(v) => setFromDate(v)} placeholder="۱۴۰۴/۰۱/۰۱" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs text-[var(--text-secondary)]">تا تاریخ</label>
                <JalaliDateInput value={toDate} onChange={(v) => setToDate(v)} placeholder="۱۴۰۴/۱۲/۲۹" />
              </div>
            </div>
          )}

          {error && <Alert variant="danger">{error}</Alert>}

          {result && (
            <Alert variant={result.failed > 0 ? 'warning' : 'success'}>
              <div className="space-y-1 text-sm">
                <p>کل اسناد در محدوده: {result.total}</p>
                <p>تبدیل‌شده: {result.promoted}</p>
                {result.failed > 0 && <p>ناموفق: {result.failed}</p>}
                {result.errors.slice(0, 3).map((e, i) => (
                  <p key={i} className="text-xs text-[var(--text-tertiary)]">سند {e.document_number}: {e.message}</p>
                ))}
              </div>
            </Alert>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={onClose} disabled={pending}>
              {result ? 'بستن' : 'انصراف'}
            </Button>
            {!result && (
              <Button variant="primary" onClick={submit} loading={pending} iconStart={<Save size={14} />}>
                تبدیل کن
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
