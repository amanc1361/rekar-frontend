'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2, Circle, ArrowRight, FileText, AlertTriangle,
  Loader2, Eye, Lock, Sparkles, Unlock,
} from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { toFa } from '@/lib/utils';
import {
  closeRevenueExpenseAction, transferProfitLossAction,
  closeBalanceSheetAction, createOpeningEntryAction,
  reopenFiscalYearFullAction,
} from '@/features/accounting/actions';
import type { FiscalYearAccounting } from '@/types/api';
import type { ClosingPreview, ClosingChecklist } from '@/features/accounting/api';
import { ClosingPreviewDialog } from './ClosingPreviewDialog';
import { OpeningStep } from './OpeningStep';
import { ChecklistCard } from './ChecklistCard';

type Props = {
  tenantId: string;
  fy: FiscalYearAccounting;
  allYears: FiscalYearAccounting[];
  initialChecklist: ClosingChecklist | null;
};

type StepKey = 're' | 'pl' | 'bs' | 'opening';

type StepDef = {
  key: StepKey;
  num: number;
  title: string;
  subtitle: string;
  entryId: string | null | undefined;
  doneAt: string | null | undefined;
  prevDone: boolean;
};

export function CloseYearWizard({ tenantId, fy: initialFy, allYears, initialChecklist }: Props) {
  const router = useRouter();
  const [fy, setFy] = useState(initialFy);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [previewStep, setPreviewStep] = useState<StepKey | null>(null);
  const [previewData, setPreviewData] = useState<ClosingPreview | null>(null);
  const [reopenInfo, setReopenInfo] = useState<string | null>(null);

  const reDone = !!fy.revenue_expense_closed_at;
  const plDone = !!fy.profit_loss_transferred_at;
  const bsDone = !!fy.balance_sheet_closed_at;
  const openingDone = !!fy.opening_entry_created_at;
  const allDone = reDone && plDone && bsDone;

  const steps: StepDef[] = [
    {
      key: 're', num: 1,
      title: 'بستن حساب‌های درآمد و هزینه',
      subtitle: 'انتقال مانده درآمدها و هزینه‌ها به حساب سود/زیان جاری',
      entryId: fy.closing_revenue_expense_entry_id,
      doneAt: fy.revenue_expense_closed_at,
      prevDone: true,
    },
    {
      key: 'pl', num: 2,
      title: 'انتقال سود/زیان به انباشته',
      subtitle: 'بستن حساب سود/زیان جاری و انتقال مانده به سود انباشته',
      entryId: fy.closing_profit_loss_entry_id,
      doneAt: fy.profit_loss_transferred_at,
      prevDone: reDone,
    },
    {
      key: 'bs', num: 3,
      title: 'صدور سند اختتامیه',
      subtitle: 'بستن همه حساب‌های ترازنامه‌ای (دارایی، بدهی، حقوق صاحبان سهام)',
      entryId: fy.closing_balance_sheet_entry_id,
      doneAt: fy.balance_sheet_closed_at,
      prevDone: plDone,
    },
  ];

  const handlePreview = async (step: StepKey) => {
    setError(null);
    setPreviewStep(step);
    setPreviewData(null);
    const { previewCloseRevenueExpenseAction, previewTransferProfitLossAction, previewCloseBalanceSheetAction } =
      await import('@/features/accounting/actions');
    const fn =
      step === 're' ? previewCloseRevenueExpenseAction :
      step === 'pl' ? previewTransferProfitLossAction :
      previewCloseBalanceSheetAction;
    const r = await fn(tenantId, fy.id);
    if (r.status === 'error') {
      setError(r.message);
      setPreviewStep(null);
      return;
    }
    setPreviewData(r.data);
  };

  const handleConfirm = (step: StepKey) => {
    setError(null);
    startTransition(async () => {
      const fn =
        step === 're' ? closeRevenueExpenseAction :
        step === 'pl' ? transferProfitLossAction :
        closeBalanceSheetAction;
      const r = await fn(tenantId, fy.id);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      setPreviewStep(null);
      setPreviewData(null);
      router.refresh();
      // Optimistic local update — مرحله‌ای که انجام شد را علامت بزن
      const now = new Date().toISOString();
      setFy((cur) => ({
        ...cur,
        revenue_expense_closed_at: step === 're' ? now : cur.revenue_expense_closed_at,
        closing_revenue_expense_entry_id: step === 're' ? r.data.id : cur.closing_revenue_expense_entry_id,
        profit_loss_transferred_at: step === 'pl' ? now : cur.profit_loss_transferred_at,
        closing_profit_loss_entry_id: step === 'pl' ? r.data.id : cur.closing_profit_loss_entry_id,
        balance_sheet_closed_at: step === 'bs' ? now : cur.balance_sheet_closed_at,
        closing_balance_sheet_entry_id: step === 'bs' ? r.data.id : cur.closing_balance_sheet_entry_id,
        status: step === 'bs' ? 'closed' : cur.status,
      }));
    });
  };

  const handleReopen = async () => {
    const msg = 'با بازکردن این دوره مالی، تمام سندهای سیستمی بستن (شامل اختتامیه و افتتاحیه) حذف می‌شوند و دوره به حالت باز برمی‌گردد. مطمئن هستید؟';
    if (!await confirmAction(msg)) return;
    setError(null);
    setReopenInfo(null);
    startTransition(async () => {
      const r = await reopenFiscalYearFullAction(tenantId, fy.id);
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      const deleted = r.data.deleted_entries.join('، ');
      setReopenInfo(`دوره مالی با موفقیت باز شد. اسناد حذف‌شده: ${deleted || 'هیچ'}`);
      setFy((cur) => ({
        ...cur,
        status: 'open',
        revenue_expense_closed_at: null,
        profit_loss_transferred_at: null,
        balance_sheet_closed_at: null,
        opening_entry_created_at: null,
        closing_revenue_expense_entry_id: null,
        closing_profit_loss_entry_id: null,
        closing_balance_sheet_entry_id: null,
        opening_entry_id: null,
      }));
      router.refresh();
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            بستن دوره مالی {fy.name}
            <FiscalYearStatusBadge status={fy.status} />
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1 tabular-nums" dir="ltr">
            {formatIsoJalali(fy.start_date)} → {formatIsoJalali(fy.end_date)}
          </p>
        </div>
        <Link href={`/tenants/${tenantId}/accounting/fiscal-years`}>
          <Button variant="ghost" iconStart={<ArrowRight size={14} />}>
            بازگشت به لیست
          </Button>
        </Link>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {reopenInfo && (
        <Alert variant="success">
          <div className="flex items-center gap-2">
            <Unlock size={16} />
            <span>{reopenInfo}</span>
          </div>
        </Alert>
      )}

      {/* اگر FY closed باشد، نمایش بازکردن */}
      {fy.status === 'closed' && (
        <Card>
          <CardContent className="p-5">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-[var(--bg-secondary)]">
                <Lock size={20} className="text-[var(--text-primary)]" />
              </div>
              <div className="flex-1">
                <h2 className="font-semibold text-[var(--text-primary)] mb-1">
                  این دوره مالی بسته است
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-3">
                  دوره مالی {fy.name} قبلاً به‌طور کامل بسته شده است. در صورت نیاز به اصلاح،
                  می‌توانید آن را مجدداً باز کنید. این کار همه سندهای سیستمی بستن (اختتامیه + افتتاحیه سال بعد) را حذف می‌کند.
                </p>
                <Button
                  variant="outline"
                  iconStart={<Unlock size={14} />}
                  onClick={handleReopen}
                  loading={pending}
                >
                  بازکردن مجدد دوره مالی
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Checklist — همیشه نمایش داده می‌شود مگر سال بسته باشد */}
      {fy.status !== 'closed' && fy.status !== 'archived' && (
        <ChecklistCard
          tenantId={tenantId}
          fyId={fy.id}
          initial={initialChecklist}
        />
      )}

      {/* جریان کلی */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg bg-[var(--info-bg,#dbeafe)]">
              <Sparkles size={20} className="text-[var(--info,#1e40af)]" />
            </div>
            <div className="flex-1">
              <h2 className="font-semibold text-[var(--text-primary)] mb-1">
                فرایند بستن دوره مالی در ۳ مرحله
              </h2>
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                با تأیید هر مرحله، یک سند حسابداری دائم به‌صورت خودکار ایجاد می‌شود.
                پس از پایان مرحله سوم، می‌توانید سند افتتاحیه را در دوره مالی بعد ثبت کنید.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* مراحل */}
      <div className="space-y-3">
        {steps.map((step) => (
          <StepCard
            key={step.key}
            step={step}
            disabled={!step.prevDone || pending}
            onPreview={() => handlePreview(step.key)}
            tenantId={tenantId}
          />
        ))}

        <OpeningStep
          fy={fy}
          allYears={allYears}
          tenantId={tenantId}
          enabled={allDone}
          openingDone={openingDone}
          onAfterCreate={() => {
            router.refresh();
            const now = new Date().toISOString();
            setFy((cur) => ({ ...cur, opening_entry_created_at: now }));
          }}
        />
      </div>

      {/* نمایش وضعیت کلی پایان */}
      {allDone && (
        <Alert variant="success">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2">
              <Lock size={16} />
              <span className="font-semibold">
                دوره مالی {fy.name} با موفقیت بسته شد
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs">
                همه سندهای این سال قفل شده‌اند.
              </span>
              <Button
                variant="outline" size="sm"
                iconStart={<Unlock size={13} />}
                onClick={handleReopen}
                loading={pending}
              >
                بازکردن مجدد
              </Button>
            </div>
          </div>
        </Alert>
      )}

      {/* Preview Dialog */}
      {previewStep && (
        <ClosingPreviewDialog
          step={previewStep}
          preview={previewData}
          loading={!previewData && !error}
          submitting={pending}
          onClose={() => {
            setPreviewStep(null);
            setPreviewData(null);
          }}
          onConfirm={() => handleConfirm(previewStep)}
        />
      )}
    </div>
  );
}

// ── Helpers ──────────────────────────────────────────────

function StepCard({
  step, disabled, onPreview, tenantId,
}: {
  step: StepDef;
  disabled: boolean;
  onPreview: () => void;
  tenantId: string;
}) {
  const done = !!step.doneAt;
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <div className={`mt-0.5 ${done ? 'text-[var(--success)]' : disabled ? 'text-[var(--text-tertiary)]' : 'text-[var(--text-primary)]'}`}>
            {done ? <CheckCircle2 size={22} /> : <Circle size={22} />}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0">
                <h3 className={`font-semibold flex items-center gap-2 ${done ? 'text-[var(--success)]' : 'text-[var(--text-primary)]'}`}>
                  <span className="text-xs px-1.5 py-0.5 rounded bg-[var(--bg-secondary)] text-[var(--text-tertiary)] tabular-nums">
                    مرحله {toFa(step.num)}
                  </span>
                  {step.title}
                  {done && <Badge variant="success">انجام شد</Badge>}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {step.subtitle}
                </p>
                {done && step.doneAt && (
                  <p className="text-xs text-[var(--text-tertiary)] mt-1.5 tabular-nums">
                    تاریخ ثبت: <span dir="ltr">{new Date(step.doneAt).toLocaleString('fa-IR')}</span>
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {done && step.entryId && (
                  <Link href={`/tenants/${tenantId}/accounting/journal/${step.entryId}`} target="_blank">
                    <Button variant="ghost" size="sm" iconStart={<FileText size={13} />}>
                      مشاهده سند
                    </Button>
                  </Link>
                )}
                {!done && (
                  <Button
                    variant={disabled ? 'ghost' : 'primary'}
                    size="sm"
                    iconStart={<Eye size={13} />}
                    onClick={onPreview}
                    disabled={disabled}
                  >
                    پیش‌نمایش و تأیید
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function FiscalYearStatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' }> = {
    open:     { label: 'باز', variant: 'success' },
    closing:  { label: 'در حال بستن', variant: 'warning' },
    closed:   { label: 'بسته', variant: 'default' },
    archived: { label: 'بایگانی', variant: 'default' },
  };
  const m = map[status] || map.open;
  return <Badge variant={m.variant}>{m.label}</Badge>;
}
