'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import {
  CheckCircle2, Circle, ChevronDown, FileText, Sparkles,
  PlusCircle, AlertTriangle,
} from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { toFa } from '@/lib/utils';
import { createOpeningEntryAction } from '@/features/accounting/actions';
import type { FiscalYearAccounting } from '@/types/api';

type Props = {
  fy: FiscalYearAccounting;
  allYears: FiscalYearAccounting[];
  tenantId: string;
  enabled: boolean;
  openingDone: boolean;
  onAfterCreate: () => void;
};

export function OpeningStep({ fy, allYears, tenantId, enabled, openingDone, onAfterCreate }: Props) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [selectedNextFy, setSelectedNextFy] = useState<string>('');

  // پیشنهاد دوره بعد: دوره مالی باز بعدی، یا اگر نبود اولین باز موجود
  const candidateYears = allYears.filter(
    (y) => y.id !== fy.id && y.status === 'open' && !y.opening_entry_id &&
           new Date(y.start_date) >= new Date(fy.end_date)
  );

  const handleCreate = () => {
    if (!selectedNextFy) {
      setError('لطفاً دوره مالی مقصد را انتخاب کنید');
      return;
    }
    setError(null);
    startTransition(async () => {
      const r = await createOpeningEntryAction(tenantId, fy.id, selectedNextFy);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      onAfterCreate();
    });
  };

  // اگر مرحله افتتاحیه قبلاً ثبت شده، فقط نمایش آن
  if (openingDone) {
    return (
      <Card>
        <CardContent className="p-5">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 text-[var(--success)]">
              <CheckCircle2 size={22} />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-semibold text-[var(--success)] flex items-center gap-2">
                  <span className="text-xs px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] text-[var(--text-tertiary)] tabular-nums">
                    مرحله {toFa(4)}
                  </span>
                  صدور سند افتتاحیه سال بعد
                </h3>
                <Badge variant="success">انجام شد</Badge>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-1">
                سند افتتاحیه در دوره مالی بعد ثبت شده است.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 ${enabled ? 'text-[var(--text-primary)]' : 'text-[var(--text-tertiary)]'}`}>
            <Circle size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
              <div>
                <h3 className="font-semibold text-[var(--text-primary)] flex items-center gap-2 flex-wrap">
                  <span className="text-xs px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] text-[var(--text-tertiary)] tabular-nums">
                    مرحله {toFa(4)}
                  </span>
                  صدور سند افتتاحیه سال بعد
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  انتقال مانده حساب‌های ترازنامه‌ای به دوره مالی بعد به‌عنوان مانده ابتدای دوره.
                </p>
              </div>
            </div>

            {!enabled && (
              <Alert variant="info" className="mt-2">
                ابتدا باید سه مرحله بستن قبلی انجام شود.
              </Alert>
            )}

            {enabled && (
              <>
                {error && (
                  <Alert variant="danger" className="mb-3">
                    {error}
                  </Alert>
                )}

                {candidateYears.length === 0 ? (
                  <Alert variant="warning">
                    <div className="flex items-start gap-2">
                      <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold">دوره مالی مقصد یافت نشد</p>
                        <p className="text-xs mt-1">
                          ابتدا باید یک دوره مالی باز با تاریخ شروع پس از {formatIsoJalali(fy.end_date)} وجود داشته باشد.
                        </p>
                        <Link href={`/tenants/${tenantId}/accounting/fiscal-years`} className="text-xs underline mt-2 inline-block">
                          ایجاد دوره مالی جدید ←
                        </Link>
                      </div>
                    </div>
                  </Alert>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-[var(--text-tertiary)] mb-1.5">
                        دوره مالی مقصد <span className="text-[var(--danger)]">*</span>
                      </label>
                      <div className="relative">
                        <select
                          value={selectedNextFy}
                          onChange={(e) => setSelectedNextFy(e.target.value)}
                          disabled={pending}
                          className="w-full h-10 px-3 pr-8 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm appearance-none focus:outline-none focus:border-[var(--text-primary)]"
                        >
                          <option value="">— انتخاب کنید —</option>
                          {candidateYears.map((y) => (
                            <option key={y.id} value={y.id}>
                              {y.name} ({formatIsoJalali(y.start_date)} → {formatIsoJalali(y.end_date)})
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)] pointer-events-none"
                        />
                      </div>
                      <p className="text-xs text-[var(--text-tertiary)] mt-1.5">
                        سند افتتاحیه به‌صورت دائم در تاریخ شروع دوره مالی مقصد ثبت می‌شود.
                      </p>
                    </div>

                    <div className="flex items-center justify-end">
                      <Button
                        variant="primary"
                        iconStart={<PlusCircle size={14} />}
                        onClick={handleCreate}
                        loading={pending}
                        disabled={!selectedNextFy || pending}
                      >
                        ایجاد سند افتتاحیه
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
