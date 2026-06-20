'use client';

import { useState, useTransition } from 'react';
import { X, Wallet, AlertCircle } from 'lucide-react';
import { Alert, Button, FormField } from '@/components/ui';
import { AccountPicker } from '@/features/accounting/components/AccountPicker';
import { markCommissionPaidAction } from '@/features/agents/actions';
import { formatNumber } from '@/lib/utils';
import type { Commission, LedgerAccount } from '@/types/api';

type Props = {
  tenantId: string;
  commission: Commission;
  onClose: () => void;
  onSuccess: (updated: Commission) => void;
};

/**
 * PayCommissionDialog — انتخاب حساب نقد/بانک برای پرداخت کمیسیون
 * با وارد کردن cash account: سند حسابداری Dr قابل پرداخت / Cr نقد ساخته می‌شود
 * بدون cash account: فقط status به paid تغییر می‌کند (بدون journal)
 */
export function PayCommissionDialog({ tenantId, commission, onClose, onSuccess }: Props) {
  const [cashAccount, setCashAccount] = useState<LedgerAccount | null>(null);
  const [skipJournal, setSkipJournal] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleConfirm = () => {
    setError(null);
    if (!skipJournal && !cashAccount) {
      setError('حساب نقد/بانک را انتخاب کنید یا گزینه «بدون سند حسابداری» را فعال کنید');
      return;
    }
    startTransition(async () => {
      const r = await markCommissionPaidAction(
        tenantId, commission.id,
        skipJournal ? undefined : cashAccount?.id,
      );
      if (r.status === 'success') {
        onSuccess(r.data);
        onClose();
      } else {
        setError(r.message);
      }
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md bg-[var(--bg-primary)] rounded-lg shadow-xl border border-[var(--border-primary)]">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-primary)]">
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Wallet size={16} className="text-[var(--primary)]" />
            پرداخت کمیسیون
          </h2>
          <button
            onClick={onClose}
            className="text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
            disabled={pending}
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {/* خلاصه کمیسیون */}
          <div className="p-3 rounded-md bg-[var(--bg-secondary)]/40 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--text-tertiary)]">دریافت‌کننده:</span>
              <span className="font-medium">{commission.agent_name_snapshot}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-tertiary)]">مبلغ:</span>
              <span className="font-bold tabular-nums">
                {formatNumber(commission.calculated_amount)} ریال
              </span>
            </div>
          </div>

          {error && (
            <Alert variant="danger">
              <AlertCircle size={12} />
              {error}
            </Alert>
          )}

          <FormField label="حساب نقد/بانک پرداخت">
            <AccountPicker
              tenantId={tenantId}
              value={cashAccount}
              onChange={setCashAccount}
              postableOnly
              placeholder="انتخاب حساب صندوق یا بانک..."
              disabled={skipJournal || pending}
            />
            <p className="mt-1 text-xs text-[var(--text-tertiary)]">
              سند حسابداری: Dr کمیسیون قابل پرداخت / Cr این حساب
            </p>
          </FormField>

          <label className="flex items-start gap-2 p-2.5 rounded-md border border-[var(--border-primary)] cursor-pointer hover:bg-[var(--bg-secondary)]/30">
            <input
              type="checkbox"
              checked={skipJournal}
              onChange={(e) => setSkipJournal(e.target.checked)}
              disabled={pending}
              className="mt-0.5"
            />
            <div>
              <div className="text-sm font-medium">پرداخت بدون سند حسابداری</div>
              <div className="text-xs text-[var(--text-tertiary)] mt-0.5">
                فقط status کمیسیون به «پرداخت‌شده» تغییر می‌کند. مناسب برای زمانی که سند به‌صورت دستی جداگانه ثبت می‌شود.
              </div>
            </div>
          </label>
        </div>

        <div className="flex items-center justify-end gap-2 p-4 border-t border-[var(--border-primary)]">
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            انصراف
          </Button>
          <Button variant="primary" onClick={handleConfirm} loading={pending}>
            تأیید پرداخت
          </Button>
        </div>
      </div>
    </div>
  );
}
