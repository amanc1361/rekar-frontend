'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { useState, useTransition, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Receipt, Plus, ArrowRight, Upload, X, Save,
  CheckCircle2, Clock, AlertTriangle, XCircle,
  Trash2, RotateCcw, Filter,
} from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import {
  createTransactionAction, deleteTransactionAction, reverseTransactionAction,
} from '@/features/pos/actions';
import { toFa, formatNumber } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import type { POSDevice, POSTransaction, TxStatus, CreateTransactionRequest } from '@/features/pos/api';

type Props = {
  tenantId: string;
  initialItems: POSTransaction[];
  initialTotal: number;
  devices: POSDevice[];
  filterDeviceId?: string;
  filterStatus?: TxStatus;
  filterFrom?: string;
  filterTo?: string;
};

export function TransactionsListClient({
  tenantId, initialItems, initialTotal, devices,
  filterDeviceId, filterStatus, filterFrom, filterTo,
}: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showNewDialog, setShowNewDialog] = useState(false);
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [pending, startTransition] = useTransition();

  const applyFilter = (updates: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    const map: Record<string, string | undefined> = {
      device_id: filterDeviceId,
      status: filterStatus,
      from: filterFrom,
      to: filterTo,
      ...updates,
    };
    Object.entries(map).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    router.push(`/tenants/${tenantId}/treasury/pos/transactions?${params.toString()}`);
  };

  const handleDelete = async (id: string) => {
    if (!await confirmAction('این تراکنش حذف شود؟')) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteTransactionAction(tenantId, id);
      if (r.status === 'error') { setError(r.message); return; }
      setItems((cur) => cur.filter((t) => t.id !== id));
    });
  };

  const handleReverse = (id: string) => {
    const reason = prompt('دلیل برگشت تراکنش:');
    if (!reason || !reason.trim()) return;
    const today = new Date().toISOString().slice(0, 10);
    setError(null);
    startTransition(async () => {
      const r = await reverseTransactionAction(tenantId, id, reason, today);
      if (r.status === 'error') { setError(r.message); return; }
      setItems((cur) => cur.map((t) => t.id === id ? r.data : t));
      setSuccessMsg('تراکنش برگشت زده شد و سند معکوس ساخته شد');
    });
  };

  return (
    <div className="space-y-4 mt-1">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            تراکنش‌های POS
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            مجموع: {toFa(initialTotal)} تراکنش
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PrintButton filename="pos-transactions" />
          <Link href={`/tenants/${tenantId}/treasury/pos`}>
            <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
          </Link>
          <Button
            variant="ghost" iconStart={<Upload size={14} />}
            onClick={() => setShowImportDialog(true)}
          >
            بارگذاری CSV
          </Button>
          <Button
            variant="primary" iconStart={<Plus size={14} />}
            onClick={() => setShowNewDialog(true)}
          >
            تراکنش جدید
          </Button>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {successMsg && (
        <Alert variant="success">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} />
            {successMsg}
          </div>
        </Alert>
      )}

      {/* Filters */}
      <Card data-no-print>
        <CardContent className="p-3">
          <div className="flex items-center gap-2 flex-wrap">
            <Filter size={12} className="text-[var(--text-tertiary)]" />

            <select
              value={filterDeviceId || ''}
              onChange={(e) => applyFilter({ device_id: e.target.value || undefined })}
              className="h-8 px-2 text-xs rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)]"
            >
              <option value="">همه دستگاه‌ها</option>
              {devices.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>

            <select
              value={filterStatus || ''}
              onChange={(e) => applyFilter({ status: e.target.value || undefined })}
              className="h-8 px-2 text-xs rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)]"
            >
              <option value="">همه وضعیت‌ها</option>
              <option value="pending">در انتظار تسویه</option>
              <option value="settled">تسویه شده</option>
              <option value="reversed">برگشت خورده</option>
              <option value="cancelled">ابطال شده</option>
            </select>

            <JalaliDateInput value={filterFrom || ''}
              onChange={(value) => applyFilter({ from: value || undefined })}
              className="h-8 px-2 text-xs rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] tabular-nums"
            />
            <span className="text-xs text-[var(--text-tertiary)]">تا</span>
            <JalaliDateInput value={filterTo || ''}
              onChange={(value) => applyFilter({ to: value || undefined })}
              className="h-8 px-2 text-xs rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] tabular-nums"
            />

            {(filterDeviceId || filterStatus || filterFrom || filterTo) && (
              <button
                onClick={() => router.push(`/tenants/${tenantId}/treasury/pos/transactions`)}
                className="text-xs text-[var(--accent,#3b82f6)] hover:underline"
              >
                پاک کردن فیلترها
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* List */}
      {items.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Receipt size={36} className="mx-auto text-[var(--text-tertiary)] mb-3 opacity-50" />
            <p className="text-sm text-[var(--text-secondary)]">تراکنشی یافت نشد</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                  <tr>
                    <th className="p-2 text-start">تاریخ</th>
                    <th className="p-2 text-start">دستگاه</th>
                    <th className="p-2 text-start">شماره مرجع</th>
                    <th className="p-2 text-start">کارت</th>
                    <th className="p-2 text-end">مبلغ</th>
                    <th className="p-2 text-start">وضعیت</th>
                    <th className="p-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((t) => (
                    <tr key={t.id} className="border-b border-[var(--border-primary)] last:border-0">
                      <td className="p-2 text-xs tabular-nums" dir="ltr">
                        {formatIsoJalali(t.transaction_date)}
                        {t.transaction_time && (
                          <span className="text-[var(--text-tertiary)] ms-1">{toFa(t.transaction_time)}</span>
                        )}
                      </td>
                      <td className="p-2 text-xs">{t.device_name}</td>
                      <td className="p-2 text-xs tabular-nums" dir="ltr">{t.reference_number || '—'}</td>
                      <td className="p-2 text-xs tabular-nums" dir="ltr">{t.card_mask || '—'}</td>
                      <td className="p-2 text-end tabular-nums font-medium">{formatNumber(t.amount)}</td>
                      <td className="p-2"><StatusBadge status={t.status} /></td>
                      <td className="p-2" data-no-print>
                        <div className="flex items-center gap-1 justify-end">
                          {(t.status === 'pending' || t.status === 'settled') && (
                            <button
                              type="button" title="برگشت تراکنش"
                              onClick={() => handleReverse(t.id)} disabled={pending}
                              className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--warning)] hover:bg-[var(--interactive-hover)]"
                            >
                              <RotateCcw size={11} />
                            </button>
                          )}
                          {(t.status === 'pending' || t.status === 'cancelled') && (
                            <button
                              type="button" title="حذف"
                              onClick={() => handleDelete(t.id)} disabled={pending}
                              className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
                            >
                              <Trash2 size={11} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* New Transaction Dialog */}
      {showNewDialog && (
        <NewTransactionDialog
          tenantId={tenantId} devices={devices}
          onClose={() => setShowNewDialog(false)}
          onCreated={(t) => {
            setItems((cur) => [t, ...cur]);
            setShowNewDialog(false);
            setSuccessMsg('تراکنش با موفقیت ثبت شد');
          }}
        />
      )}

      {/* Import Dialog */}
      {showImportDialog && (
        <ImportDialog
          tenantId={tenantId} devices={devices}
          onClose={() => setShowImportDialog(false)}
          onImported={(msg) => {
            setShowImportDialog(false);
            setSuccessMsg(msg);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}

// ── Status Badge ────────────────────────────────────────────

function StatusBadge({ status }: { status: TxStatus }) {
  const map: Record<TxStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'danger'; Icon: any }> = {
    pending:   { label: 'در انتظار',  variant: 'warning', Icon: Clock },
    settled:   { label: 'تسویه شده', variant: 'success', Icon: CheckCircle2 },
    reversed:  { label: 'برگشت',      variant: 'danger',  Icon: AlertTriangle },
    cancelled: { label: 'ابطال',       variant: 'default', Icon: XCircle },
  };
  const { label, variant, Icon } = map[status];
  return (
    <span className="inline-flex items-center gap-1">
      <Badge variant={variant} size="sm">
        <span className="inline-flex items-center gap-1">
          <Icon size={9} />
          {label}
        </span>
      </Badge>
    </span>
  );
}

// ── New Transaction Dialog ──────────────────────────────────

function NewTransactionDialog({
  tenantId, devices, onClose, onCreated,
}: {
  tenantId: string;
  devices: POSDevice[];
  onClose: () => void;
  onCreated: (t: POSTransaction) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const now = new Date().toTimeString().slice(0, 5);
  const [form, setForm] = useState<CreateTransactionRequest>({
    device_id: devices.find((d) => d.is_active)?.id || '',
    transaction_date: today,
    transaction_time: now,
    amount: '',
    reference_number: '',
    terminal_ref: '',
    card_mask: '',
    description: '',
    notes: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleSubmit = () => {
    if (!form.device_id) { setError('انتخاب دستگاه الزامی است'); return; }
    if (!form.amount || Number(form.amount) <= 0) { setError('مبلغ معتبر وارد کنید'); return; }
    setError(null);
    startTransition(async () => {
      const r = await createTransactionAction(tenantId, form);
      if (r.status === 'error') { setError(r.message); return; }
      onCreated(r.data);
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <Card className="w-full max-w-lg" onClick={(e: any) => e.stopPropagation()}>
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">تراکنش POS جدید</h3>
            <button onClick={onClose} className="text-[var(--text-tertiary)]">
              <X size={14} />
            </button>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              دستگاه <span className="text-[var(--danger)]">*</span>
            </label>
            <select
              value={form.device_id}
              onChange={(e) => setForm({ ...form, device_id: e.target.value })}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            >
              <option value="">— انتخاب —</option>
              {devices.filter((d) => d.is_active).map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">تاریخ</label>
              <JalaliDateInput value={form.transaction_date}
                onChange={(value) => setForm({ ...form, transaction_date: value })}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">ساعت</label>
              <input
                type="time" value={form.transaction_time || ''} dir="ltr"
                onChange={(e) => setForm({ ...form, transaction_time: e.target.value })}
                disabled={pending}
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">
              مبلغ (ریال) <span className="text-[var(--danger)]">*</span>
            </label>
            <input
              type="number" min={0} value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              disabled={pending} dir="ltr"
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">شماره مرجع (RRN)</label>
              <input
                type="text" value={form.reference_number}
                onChange={(e) => setForm({ ...form, reference_number: e.target.value })}
                disabled={pending} dir="ltr"
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-tertiary)] mb-1">کارت (ماسک)</label>
              <input
                type="text" value={form.card_mask}
                onChange={(e) => setForm({ ...form, card_mask: e.target.value })}
                disabled={pending} dir="ltr"
                placeholder="مثلاً ۶۲۱۹****۱۲۳۴"
                className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">توضیحات</label>
            <input
              type="text" value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            />
          </div>

          {error && <Alert variant="danger">{error}</Alert>}

          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>انصراف</Button>
            <Button
              variant="primary" onClick={handleSubmit} loading={pending}
              iconStart={<Save size={14} />}
            >
              ثبت تراکنش
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ── Import Dialog ───────────────────────────────────────────

function ImportDialog({
  tenantId, devices, onClose, onImported,
}: {
  tenantId: string;
  devices: POSDevice[];
  onClose: () => void;
  onImported: (msg: string) => void;
}) {
  const [deviceId, setDeviceId] = useState(devices.find((d) => d.is_active)?.id || '');
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const handleUpload = async () => {
    if (!deviceId) { setError('انتخاب دستگاه الزامی است'); return; }
    const file = fileRef.current?.files?.[0];
    if (!file) { setError('فایلی انتخاب نشده'); return; }

    setPending(true); setError(null);
    try {
      // ساخت formData با fetch مستقیم (Server Actions با FormData پیچیده‌تر است)
      const fd = new FormData();
      fd.append('device_id', deviceId);
      fd.append('file', file);

      // استفاده از proxy API route
      const res = await fetch(`/api/proxy/treasury/pos/transactions/import?tenant_id=${tenantId}`, {
        method: 'POST', body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'بارگذاری ناموفق بود');
        return;
      }
      onImported(`${data.imported} تراکنش بارگذاری شد، ${data.skipped} تکراری، ${data.failed} خطا`);
    } catch (e) {
      setError('خطای ارتباط');
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={onClose}>
      <Card className="w-full max-w-md" onClick={(e: any) => e.stopPropagation()}>
        <CardContent className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">بارگذاری CSV تراکنش‌ها</h3>
            <button onClick={onClose} className="text-[var(--text-tertiary)]">
              <X size={14} />
            </button>
          </div>

          <Alert variant="info">
            <p className="text-xs">
              ستون‌ها به ترتیب: تاریخ، ساعت، مبلغ، شماره مرجع، شماره پایانه، کارت، توضیح
            </p>
          </Alert>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">دستگاه</label>
            <select
              value={deviceId}
              onChange={(e) => setDeviceId(e.target.value)}
              disabled={pending}
              className="w-full h-9 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
            >
              <option value="">— انتخاب —</option>
              {devices.filter((d) => d.is_active).map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[var(--text-tertiary)] mb-1">فایل CSV</label>
            <input
              ref={fileRef} type="file" accept=".csv,.txt"
              disabled={pending}
              className="w-full text-sm"
            />
          </div>

          {error && <Alert variant="danger">{error}</Alert>}

          <div className="flex items-center justify-end gap-2">
            <Button variant="ghost" onClick={onClose}>انصراف</Button>
            <Button
              variant="primary" onClick={handleUpload} loading={pending}
              iconStart={<Upload size={14} />}
            >
              بارگذاری
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
