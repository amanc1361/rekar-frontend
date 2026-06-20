'use client';

import { X, Loader2, AlertCircle } from 'lucide-react';
import { Button, Alert } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import type { ClosingPreview } from '@/features/accounting/api';

type Props = {
  step: 're' | 'pl' | 'bs' | 'opening';
  preview: ClosingPreview | null;
  loading: boolean;
  submitting: boolean;
  onClose: () => void;
  onConfirm: () => void;
};

const STEP_TITLES: Record<string, string> = {
  re:      'پیش‌نمایش بستن حساب‌های درآمد و هزینه',
  pl:      'پیش‌نمایش انتقال سود/زیان به انباشته',
  bs:      'پیش‌نمایش سند اختتامیه',
  opening: 'پیش‌نمایش سند افتتاحیه',
};

export function ClosingPreviewDialog({
  step, preview, loading, submitting, onClose, onConfirm,
}: Props) {
  const balanced = preview && preview.total_debit === preview.total_credit;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-[var(--bg-primary)] rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-primary)]">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">
            {STEP_TITLES[step]}
          </h2>
          <Button variant="ghost" size="sm" iconStart={<X size={16} />} onClick={onClose}>
            بستن
          </Button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto p-5">
          {loading && (
            <div className="flex items-center justify-center py-12 text-[var(--text-secondary)]">
              <Loader2 size={20} className="animate-spin ml-2" />
              در حال محاسبه پیش‌نمایش...
            </div>
          )}

          {preview && (
            <>
              <p className="text-sm text-[var(--text-secondary)] mb-4">
                {preview.description}
              </p>

              {/* Journal entry preview - two-column with debit/credit */}
              <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                    <tr className="border-b border-[var(--border-primary)]">
                      <th className="px-3 py-2 text-start w-20">کد حساب</th>
                      <th className="px-3 py-2 text-start">نام حساب</th>
                      <th className="px-3 py-2 text-start">شرح</th>
                      <th className="px-3 py-2 text-end w-32">بدهکار</th>
                      <th className="px-3 py-2 text-end w-32">بستانکار</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.lines.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-3 py-8 text-center text-sm text-[var(--text-tertiary)]">
                          هیچ سطری برای ثبت وجود ندارد
                        </td>
                      </tr>
                    ) : preview.lines.map((l, i) => (
                      <tr key={i} className="border-b border-[var(--border-primary)] last:border-0">
                        <td className="px-3 py-2 font-mono text-xs tabular-nums text-[var(--text-secondary)]">
                          {l.account_code ? toFa(l.account_code) : '—'}
                        </td>
                        <td className="px-3 py-2 text-[var(--text-primary)]">{l.account_name}</td>
                        <td className="px-3 py-2 text-xs text-[var(--text-secondary)]">{l.description}</td>
                        <td className="px-3 py-2 text-end tabular-nums">
                          {Number(l.debit) > 0 ? formatNumber(l.debit) : '—'}
                        </td>
                        <td className="px-3 py-2 text-end tabular-nums text-[var(--success)]">
                          {Number(l.credit) > 0 ? formatNumber(l.credit) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-[var(--bg-secondary)] font-semibold">
                    <tr>
                      <td colSpan={3} className="px-3 py-2 text-end text-xs">جمع کل</td>
                      <td className="px-3 py-2 text-end tabular-nums">{formatNumber(preview.total_debit)}</td>
                      <td className="px-3 py-2 text-end tabular-nums text-[var(--success)]">{formatNumber(preview.total_credit)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Net effect */}
              {preview.net_effect && (
                <div className="mt-4 p-3 rounded-md bg-[var(--bg-secondary)] border border-[var(--border-primary)]">
                  <p className="text-sm">
                    <span className="text-[var(--text-tertiary)]">اثر خالص: </span>
                    <span className="font-semibold tabular-nums">{preview.net_effect}</span>
                  </p>
                </div>
              )}

              {/* Balance check */}
              {!balanced && preview.lines.length > 0 && (
                <Alert variant="warning" className="mt-4">
                  <div className="flex items-center gap-2">
                    <AlertCircle size={16} />
                    <span>بدهکار و بستانکار برابر نیستند. این سند ممکن است نامتوازن باشد.</span>
                  </div>
                </Alert>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-t border-[var(--border-primary)]">
          <p className="text-xs text-[var(--text-tertiary)]">
            با تأیید، سند به‌صورت قطعی ثبت می‌شود و قابل ویرایش نخواهد بود.
          </p>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={onClose} disabled={submitting}>
              انصراف
            </Button>
            <Button
              variant="primary"
              onClick={onConfirm}
              loading={submitting}
              disabled={!preview || preview.lines.length === 0 || !balanced}
            >
              تأیید و ثبت سند
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
