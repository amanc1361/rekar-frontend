'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, XCircle, Share2, Ban, Trash2, AlertCircle, Building2, Clock, FileText, ArrowDownLeft, ArrowUpRight, ChevronRight, X, Receipt, RefreshCw } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  depositChequeAction, clearChequeAction, bounceChequeAction,
  endorseChequeAction, cancelChequeAction, deleteChequeAction,
} from '@/features/accounting/actions';
import type {
  Cheque, ChequeEvent, ChequeEventType, ChequeStatus, BankAccount,
} from '@/features/accounting/api';
import type { FloatingSub } from '@/types/api';
import { StatusBadge } from '../ChequesListClient';

type DialogType = 'deposit' | 'clear' | 'bounce' | 'endorse' | 'cancel' | null;

type Props = {
  tenantId: string;
  cheque: Cheque;
  initialEvents: ChequeEvent[];
  bankAccounts: BankAccount[];
  suppliers: FloatingSub[];
};

export function ChequeDetailClient({
  tenantId, cheque: initialCheque, initialEvents, bankAccounts, suppliers,
}: Props) {
  const router = useRouter();
  const [cheque, setCheque] = useState(initialCheque);
  const [events, setEvents] = useState(initialEvents);
  const [dialog, setDialog] = useState<DialogType>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const isReceived = cheque.direction === 'received';

  // مجاز بودن هر عملیات بسته به وضعیت + جهت
  const canDeposit = isReceived && cheque.status === 'in_hand';
  const canClear = (isReceived && (cheque.status === 'in_hand' || cheque.status === 'deposited'))
                 || (!isReceived && cheque.status === 'issued');
  const canBounce = (isReceived && (cheque.status === 'in_hand' || cheque.status === 'deposited'))
                  || (!isReceived && cheque.status === 'issued');
  const canEndorse = isReceived && cheque.status === 'in_hand';
  const canCancel = !isReceived && cheque.status === 'issued';
  const canEdit = cheque.status === 'in_hand' || cheque.status === 'issued';
  const canDelete = canEdit && events.length <= 1;

  const handleSuccess = (msg: string) => {
    setDialog(null);
    setError(null);
    router.refresh();
  };

  const handleDelete = async () => {
    if (!await confirmAction(`چک شماره ${cheque.cheque_number} حذف شود؟`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteChequeAction(tenantId, cheque.id);
      if (r.status === 'error') { setError(r.message); return; }
      router.push(`/tenants/${tenantId}/treasury/cheques`);
    });
  };

  return (
    <div className="space-y-4 mt-1">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            چک شماره <span className="font-mono tabular-nums">{toFa(cheque.cheque_number)}</span>
            <StatusBadge status={cheque.status} />
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1 flex items-center gap-2">
            {isReceived ? (
              <><ArrowDownLeft size={13} className="text-[var(--success)]" />دریافتی از</>
            ) : (
              <><ArrowUpRight size={13} className="text-[var(--danger)]" />پرداختی به</>
            )}
            <span className="font-medium">{cheque.counterparty_name}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/treasury/cheques`}>
            <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
          </Link>
          {canDelete && (
            <Button variant="ghost" onClick={handleDelete} disabled={pending}
              iconStart={<Trash2 size={14} className="text-[var(--danger)]" />}>
              حذف
            </Button>
          )}
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      {/* Urgency banner */}
      {(cheque.urgency === 'overdue' || cheque.urgency === 'urgent') &&
       cheque.status !== 'cleared' && cheque.status !== 'cancelled' && cheque.status !== 'bounced' && (
        <UrgencyBanner cheque={cheque} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        {/* Left column — info */}
        <div className="lg:col-span-2 space-y-3">
          <ChequeInfoCard cheque={cheque} />
          <TimelineCard tenantId={tenantId} events={events} />
        </div>

        {/* Right column — actions */}
        <div className="space-y-3">
          {/* Amount */}
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-xs text-[var(--text-tertiary)] mb-1">مبلغ چک</div>
              <div className="text-3xl font-bold tabular-nums">{formatNumber(cheque.amount)}</div>
              <div className="text-xs text-[var(--text-tertiary)] mt-1">
                {cheque.currency_code === 'IRR' ? 'ریال' : cheque.currency_code}
              </div>
            </CardContent>
          </Card>

          {/* Operations */}
          {cheque.status !== 'cleared' && cheque.status !== 'cancelled' && (
            <Card>
              <CardContent className="p-4 space-y-2">
                <h3 className="font-semibold text-sm mb-3">عملیات</h3>
                {canDeposit && (
                  <OpButton
                    label="واگذاری به بانک"
                    description="چک نزد بانک گذاشته می‌شود تا وصول کند"
                    icon={<Building2 size={14} />}
                    onClick={() => setDialog('deposit')}
                    disabled={pending}
                    variant="default"
                  />
                )}
                {canClear && (
                  <OpButton
                    label={isReceived ? 'وصول چک' : 'پرداخت چک'}
                    description={isReceived ? 'چک وصول شد، بانک واریز کرد' : 'چک از حساب کسر شد'}
                    icon={<CheckCircle2 size={14} />}
                    onClick={() => setDialog('clear')}
                    disabled={pending}
                    variant="success"
                  />
                )}
                {canBounce && (
                  <OpButton
                    label="ثبت برگشت"
                    description={isReceived ? 'چک از طرف بانک برگشت خورد' : 'چک ما برگشت خورد'}
                    icon={<XCircle size={14} />}
                    onClick={() => setDialog('bounce')}
                    disabled={pending}
                    variant="danger"
                  />
                )}
                {canEndorse && (
                  <OpButton
                    label="ظهرنویسی به دیگری"
                    description="چک را به تامین‌کننده‌ای منتقل کن"
                    icon={<Share2 size={14} />}
                    onClick={() => setDialog('endorse')}
                    disabled={pending}
                    variant="default"
                  />
                )}
                {canCancel && (
                  <OpButton
                    label="ابطال چک"
                    description="چک از گردونه خارج شود"
                    icon={<Ban size={14} />}
                    onClick={() => setDialog('cancel')}
                    disabled={pending}
                    variant="danger"
                  />
                )}
              </CardContent>
            </Card>
          )}

          {/* Status note */}
          {cheque.status === 'cleared' && (
            <Alert variant="success">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={14} />
                {isReceived ? 'این چک وصول شده است' : 'این چک پرداخت شده است'}
              </div>
            </Alert>
          )}
          {cheque.status === 'bounced' && (
            <Alert variant="danger">
              <div className="flex items-center gap-2">
                <XCircle size={14} />
                این چک برگشت خورده است
              </div>
            </Alert>
          )}
          {cheque.status === 'cancelled' && (
            <Alert variant="warning">
              <div className="flex items-center gap-2">
                <Ban size={14} />
                این چک ابطال شده است
              </div>
            </Alert>
          )}
        </div>
      </div>

      {/* Dialogs */}
      {dialog === 'deposit' && (
        <DepositDialog
          tenantId={tenantId} chequeId={cheque.id}
          bankAccounts={bankAccounts}
          onClose={() => setDialog(null)}
          onSuccess={() => handleSuccess('چک به بانک واگذار شد')}
        />
      )}
      {dialog === 'clear' && (
        <ClearDialog
          tenantId={tenantId} cheque={cheque}
          bankAccounts={bankAccounts}
          onClose={() => setDialog(null)}
          onSuccess={() => handleSuccess('چک وصول شد')}
        />
      )}
      {dialog === 'bounce' && (
        <BounceDialog
          tenantId={tenantId} chequeId={cheque.id}
          onClose={() => setDialog(null)}
          onSuccess={() => handleSuccess('برگشت ثبت شد')}
        />
      )}
      {dialog === 'endorse' && (
        <EndorseDialog
          tenantId={tenantId} chequeId={cheque.id}
          suppliers={suppliers}
          onClose={() => setDialog(null)}
          onSuccess={() => handleSuccess('چک ظهرنویسی شد')}
        />
      )}
      {dialog === 'cancel' && (
        <CancelDialog
          tenantId={tenantId} chequeId={cheque.id}
          onClose={() => setDialog(null)}
          onSuccess={() => handleSuccess('چک ابطال شد')}
        />
      )}
    </div>
  );
}

// ── Urgency Banner ──────────────────────────────────────────

function UrgencyBanner({ cheque }: { cheque: Cheque }) {
  const overdue = cheque.urgency === 'overdue';
  return (
    <Alert variant={overdue ? 'danger' : 'warning'}>
      <div className="flex items-center gap-2">
        <AlertCircle size={16} />
        {overdue ? (
          <>این چک {toFa(Math.abs(cheque.days_until_due))} روز از سررسید گذشته است</>
        ) : (
          <>سررسید چک {cheque.days_until_due === 0 ? 'امروز' : `${toFa(cheque.days_until_due)} روز دیگر`} است</>
        )}
      </div>
    </Alert>
  );
}

// ── Cheque Info Card ────────────────────────────────────────

function ChequeInfoCard({ cheque }: { cheque: Cheque }) {
  return (
    <Card>
      <CardContent className="p-4">
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
          <FileText size={16} />
          اطلاعات چک
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <InfoRow label="شماره چک" value={toFa(cheque.cheque_number)} mono />
          {cheque.cheque_serial && (
            <InfoRow label="سری چک" value={toFa(cheque.cheque_serial)} mono />
          )}
          <InfoRow label="نام بانک" value={cheque.bank_name} />
          {cheque.branch_name && (
            <InfoRow label="شعبه" value={cheque.branch_name} />
          )}
          <InfoRow label="تاریخ صدور" value={formatIsoJalali(cheque.issue_date)} mono />
          <InfoRow label="تاریخ سررسید" value={formatIsoJalali(cheque.due_date)} mono />
          {cheque.payer_name && (
            <InfoRow label="نام صاحب حساب" value={cheque.payer_name} />
          )}
          <InfoRow label="طرف معامله" value={cheque.counterparty_name} />
        </div>
        {(cheque.description || cheque.notes) && (
          <div className="mt-3 pt-3 border-t border-[var(--border-primary)]">
            {cheque.description && (
              <div className="text-sm mb-1">
                <span className="text-[var(--text-tertiary)] text-xs">شرح: </span>
                {cheque.description}
              </div>
            )}
            {cheque.notes && (
              <div className="text-xs text-[var(--text-tertiary)]">
                {cheque.notes}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <span className="text-[var(--text-tertiary)] text-xs">{label}: </span>
      <span className={mono ? 'font-mono tabular-nums' : ''}>{value}</span>
    </div>
  );
}

// ── Timeline ────────────────────────────────────────────────

function TimelineCard({ tenantId, events }: { tenantId: string; events: ChequeEvent[] }) {
  return (
    <Card>
      <CardContent className="p-4">
        <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
          <Clock size={16} />
          تاریخچه رویدادها
          <Badge variant="default">{toFa(events.length)}</Badge>
        </h3>
        {events.length === 0 ? (
          <p className="text-xs text-[var(--text-tertiary)] text-center py-4">
            هنوز رویدادی ثبت نشده
          </p>
        ) : (
          <div className="space-y-3">
            {events.map((evt, i) => (
              <EventRow key={evt.id} tenantId={tenantId} event={evt} isLast={i === events.length - 1} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function EventRow({ tenantId, event, isLast }: { tenantId: string; event: ChequeEvent; isLast: boolean }) {
  const meta = getEventMeta(event.event_type);
  return (
    <div className="flex gap-3 relative">
      {/* Timeline line */}
      {!isLast && (
        <div className="absolute top-7 right-3.5 w-px h-full bg-[var(--border-primary)]" />
      )}
      {/* Icon */}
      <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${meta.bg}`}>
        <meta.Icon size={13} className={meta.color} />
      </div>
      {/* Content */}
      <div className="flex-1 min-w-0 pb-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="font-semibold text-sm">{meta.label}</div>
          <div className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">
            {formatIsoJalali(event.event_date)}
          </div>
        </div>
        {event.description && (
          <p className="text-xs text-[var(--text-secondary)] mt-1">{event.description}</p>
        )}
        {event.reason && (
          <p className="text-xs text-[var(--text-tertiary)] mt-0.5">دلیل: {event.reason}</p>
        )}
        {event.related_bank_account_name && (
          <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
            حساب: {event.related_bank_account_name}
          </p>
        )}
        {event.related_counterparty_name && (
          <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
            به: {event.related_counterparty_name}
          </p>
        )}
        {event.document_number > 0 && event.journal_entry_id && (
          <Link
            href={`/tenants/${tenantId}/accounting/journal/${event.journal_entry_id}`}
            className="inline-flex items-center gap-1 text-xs text-[var(--accent,#3b82f6)] hover:underline mt-1"
          >
            <Receipt size={11} />
            سند #{toFa(event.document_number)}
          </Link>
        )}
      </div>
    </div>
  );
}

function getEventMeta(t: ChequeEventType) {
  const map: Record<ChequeEventType, { label: string; Icon: any; bg: string; color: string }> = {
    receive:         { label: 'دریافت چک',       Icon: ArrowDownLeft, bg: 'bg-[var(--info-bg,#dbeafe)]',   color: 'text-[var(--info,#1e40af)]' },
    deposit:         { label: 'واگذاری به بانک', Icon: Building2,     bg: 'bg-[var(--bg-secondary)]',      color: 'text-[var(--text-primary)]' },
    clear_received:  { label: 'وصول چک',         Icon: CheckCircle2,  bg: 'bg-[var(--success-bg,#dcfce7)]', color: 'text-[var(--success,#15803d)]' },
    bounce_received: { label: 'برگشت چک',        Icon: XCircle,       bg: 'bg-[var(--danger-bg,#fee2e2)]', color: 'text-[var(--danger,#991b1b)]' },
    endorse:         { label: 'ظهرنویسی',       Icon: Share2,        bg: 'bg-[var(--bg-secondary)]',      color: 'text-[var(--text-primary)]' },
    return_to_payer: { label: 'عودت',            Icon: RefreshCw,     bg: 'bg-[var(--bg-secondary)]',      color: 'text-[var(--text-primary)]' },
    issue:           { label: 'صدور چک',         Icon: ArrowUpRight,  bg: 'bg-[var(--info-bg,#dbeafe)]',   color: 'text-[var(--info,#1e40af)]' },
    clear_issued:    { label: 'پرداخت چک',       Icon: CheckCircle2,  bg: 'bg-[var(--success-bg,#dcfce7)]', color: 'text-[var(--success,#15803d)]' },
    bounce_issued:   { label: 'برگشت چک ما',     Icon: XCircle,       bg: 'bg-[var(--danger-bg,#fee2e2)]', color: 'text-[var(--danger,#991b1b)]' },
    cancel:          { label: 'ابطال',           Icon: Ban,           bg: 'bg-[var(--danger-bg,#fee2e2)]', color: 'text-[var(--danger,#991b1b)]' },
  };
  return map[t] || { label: t, Icon: AlertCircle, bg: 'bg-[var(--bg-secondary)]', color: 'text-[var(--text-tertiary)]' };
}

// ── Operation Button ────────────────────────────────────────

function OpButton({
  label, description, icon, onClick, disabled, variant,
}: {
  label: string; description: string; icon: React.ReactNode;
  onClick: () => void; disabled: boolean;
  variant: 'default' | 'success' | 'danger';
}) {
  const colors = {
    default: 'hover:bg-[var(--bg-secondary)]',
    success: 'hover:bg-[var(--success-bg,#dcfce7)]/40 hover:border-[var(--success)]',
    danger:  'hover:bg-[var(--danger-bg,#fee2e2)]/40 hover:border-[var(--danger)]',
  };
  return (
    <button
      type="button" onClick={onClick} disabled={disabled}
      className={`w-full p-3 rounded-md border border-[var(--border-primary)] text-start transition-colors ${colors[variant]} disabled:opacity-50`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {icon}
          <span className="font-semibold text-sm">{label}</span>
        </div>
        <ChevronRight size={14} className="text-[var(--text-tertiary)] shrink-0" />
      </div>
      <p className="text-xs text-[var(--text-tertiary)] mt-1 mr-6">{description}</p>
    </button>
  );
}

// ── Dialogs ─────────────────────────────────────────────────

function DialogShell({
  title, children, onClose,
}: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="bg-[var(--bg-primary)] rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b border-[var(--border-primary)]">
          <h2 className="font-semibold">{title}</h2>
          <button onClick={onClose} className="w-7 h-7 rounded hover:bg-[var(--interactive-hover)] flex items-center justify-center">
            <X size={14} />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

function DepositDialog({
  tenantId, chequeId, bankAccounts, onClose, onSuccess,
}: {
  tenantId: string; chequeId: string;
  bankAccounts: BankAccount[];
  onClose: () => void; onSuccess: () => void;
}) {
  const [bankAccountId, setBankAccountId] = useState(bankAccounts[0]?.id || '');
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSubmit = () => {
    if (!bankAccountId) { setError('انتخاب حساب بانکی الزامی است'); return; }
    setError(null);
    startTransition(async () => {
      const r = await depositChequeAction(tenantId, chequeId, bankAccountId, eventDate);
      if (r.status === 'error') { setError(r.message); return; }
      onSuccess();
    });
  };

  return (
    <DialogShell title="واگذاری چک به بانک" onClose={onClose}>
      {bankAccounts.length === 0 ? (
        <Alert variant="warning">ابتدا یک حساب بانکی فعال ثبت کنید</Alert>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              حساب بانکی <span className="text-[var(--danger)]">*</span>
            </label>
            <select
              value={bankAccountId} onChange={(e) => setBankAccountId(e.target.value)}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            >
              {bankAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.bank_name} — {acc.account_number}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">تاریخ واگذاری</label>
            <JalaliDateInput value={eventDate} onChange={(value) => setEventDate(value)}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            />
          </div>
          {error && <Alert variant="danger">{error}</Alert>}
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={onClose} disabled={pending}>انصراف</Button>
            <Button variant="primary" onClick={handleSubmit} loading={pending}>
              ثبت واگذاری
            </Button>
          </div>
        </div>
      )}
    </DialogShell>
  );
}

function ClearDialog({
  tenantId, cheque, bankAccounts, onClose, onSuccess,
}: {
  tenantId: string; cheque: Cheque;
  bankAccounts: BankAccount[];
  onClose: () => void; onSuccess: () => void;
}) {
  // برای issued: حساب چک ما خودکار
  const isReceived = cheque.direction === 'received';
  const [bankAccountId, setBankAccountId] = useState(
    isReceived
      ? bankAccounts[0]?.id || ''
      : cheque.bank_account_id || bankAccounts[0]?.id || '',
  );
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSubmit = () => {
    if (!bankAccountId) { setError('انتخاب حساب بانکی الزامی است'); return; }
    setError(null);
    startTransition(async () => {
      const r = await clearChequeAction(tenantId, cheque.id, bankAccountId, eventDate);
      if (r.status === 'error') { setError(r.message); return; }
      onSuccess();
    });
  };

  return (
    <DialogShell title={isReceived ? 'وصول چک' : 'پرداخت چک'} onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            حساب بانکی {isReceived ? '(مقصد واریز)' : '(از این حساب کسر می‌شود)'}
            <span className="text-[var(--danger)]"> *</span>
          </label>
          <select
            value={bankAccountId} onChange={(e) => setBankAccountId(e.target.value)}
            disabled={pending || !isReceived}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm disabled:opacity-60"
          >
            {bankAccounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.bank_name} — {acc.account_number}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">تاریخ {isReceived ? 'وصول' : 'پرداخت'}</label>
          <JalaliDateInput value={eventDate} onChange={(value) => setEventDate(value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
        </div>
        {error && <Alert variant="danger">{error}</Alert>}
        <Alert variant="info">
          <div className="text-xs">
            با این عملیات، یک سند ژورنال خودکار ثبت خواهد شد
          </div>
        </Alert>
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={pending}>انصراف</Button>
          <Button variant="primary" onClick={handleSubmit} loading={pending}>
            ثبت {isReceived ? 'وصول' : 'پرداخت'}
          </Button>
        </div>
      </div>
    </DialogShell>
  );
}

function BounceDialog({
  tenantId, chequeId, onClose, onSuccess,
}: {
  tenantId: string; chequeId: string;
  onClose: () => void; onSuccess: () => void;
}) {
  const [reason, setReason] = useState('');
  const [feeAmount, setFeeAmount] = useState('0');
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSubmit = () => {
    if (!reason.trim()) { setError('دلیل برگشت الزامی است'); return; }
    setError(null);
    startTransition(async () => {
      const r = await bounceChequeAction(tenantId, chequeId, reason, feeAmount || '0', eventDate);
      if (r.status === 'error') { setError(r.message); return; }
      onSuccess();
    });
  };

  return (
    <DialogShell title="ثبت برگشت چک" onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            دلیل برگشت <span className="text-[var(--danger)]">*</span>
          </label>
          <input
            type="text" value={reason} onChange={(e) => setReason(e.target.value)}
            disabled={pending}
            placeholder="موجودی کافی نیست، امضا مغایر، ..."
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">کارمزد برگشت (اختیاری)</label>
          <input
            type="text" value={feeAmount} onChange={(e) => setFeeAmount(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">تاریخ برگشت</label>
          <JalaliDateInput value={eventDate} onChange={(value) => setEventDate(value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
        </div>
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={pending}>انصراف</Button>
          <Button variant="primary" onClick={handleSubmit} loading={pending}>
            ثبت برگشت
          </Button>
        </div>
      </div>
    </DialogShell>
  );
}

function EndorseDialog({
  tenantId, chequeId, suppliers, onClose, onSuccess,
}: {
  tenantId: string; chequeId: string;
  suppliers: FloatingSub[];
  onClose: () => void; onSuccess: () => void;
}) {
  const [counterpartyId, setCounterpartyId] = useState(suppliers[0]?.id || '');
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSubmit = () => {
    if (!counterpartyId) { setError('انتخاب تامین‌کننده الزامی است'); return; }
    setError(null);
    startTransition(async () => {
      const r = await endorseChequeAction(tenantId, chequeId, counterpartyId, eventDate);
      if (r.status === 'error') { setError(r.message); return; }
      onSuccess();
    });
  };

  return (
    <DialogShell title="ظهرنویسی چک" onClose={onClose}>
      {suppliers.length === 0 ? (
        <Alert variant="warning">ابتدا حداقل یک تامین‌کننده ثبت کنید</Alert>
      ) : (
        <div className="space-y-3">
          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              تامین‌کننده مقصد <span className="text-[var(--danger)]">*</span>
            </label>
            <select
              value={counterpartyId} onChange={(e) => setCounterpartyId(e.target.value)}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            >
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">تاریخ ظهرنویسی</label>
            <JalaliDateInput value={eventDate} onChange={(value) => setEventDate(value)}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            />
          </div>
          {error && <Alert variant="danger">{error}</Alert>}
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={onClose} disabled={pending}>انصراف</Button>
            <Button variant="primary" onClick={handleSubmit} loading={pending}>
              ثبت ظهرنویسی
            </Button>
          </div>
        </div>
      )}
    </DialogShell>
  );
}

function CancelDialog({
  tenantId, chequeId, onClose, onSuccess,
}: {
  tenantId: string; chequeId: string;
  onClose: () => void; onSuccess: () => void;
}) {
  const [reason, setReason] = useState('');
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSubmit = () => {
    if (!reason.trim()) { setError('دلیل ابطال الزامی است'); return; }
    setError(null);
    startTransition(async () => {
      const r = await cancelChequeAction(tenantId, chequeId, reason, eventDate);
      if (r.status === 'error') { setError(r.message); return; }
      onSuccess();
    });
  };

  return (
    <DialogShell title="ابطال چک" onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">
            دلیل ابطال <span className="text-[var(--danger)]">*</span>
          </label>
          <input
            type="text" value={reason} onChange={(e) => setReason(e.target.value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs text-[var(--text-tertiary)] mb-1">تاریخ ابطال</label>
          <JalaliDateInput value={eventDate} onChange={(value) => setEventDate(value)}
            disabled={pending}
            className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
          />
        </div>
        {error && <Alert variant="danger">{error}</Alert>}
        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={pending}>انصراف</Button>
          <Button variant="primary" onClick={handleSubmit} loading={pending}>
            تأیید ابطال
          </Button>
        </div>
      </div>
    </DialogShell>
  );
}
