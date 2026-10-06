'use client';

import Link from 'next/link';
import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Play, X, CheckCircle2, Plus, Send, ArrowLeftRight, PackageCheck,
} from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import {
  startOrderAction, cancelOrderAction, completeOrderAction,
  createIssueAction, postIssueAction, cancelIssueAction, deleteIssueAction,
  createReceiptAction, postReceiptAction, cancelReceiptAction,
  remainingMaterialsAction, convertLegacyAction,
} from '@/features/manufacturing/actions';
import type {
  ProductionOrder, MaterialIssue, ProductionReceipt,
  BillOfMaterials, ProductionOrderStatus, MaterialIssueStatus, ProductionReceiptStatus,
} from '@/features/manufacturing/types';
import { CostTracePanel } from '@/features/manufacturing/components/CostTracePanel';
import { MaterialReturnsPanel } from '@/features/manufacturing/components/MaterialReturnsPanel';
import { OrderCostingPanel } from '@/features/manufacturing/components/OrderCostingPanel';
import { OrderVariancePanel } from '@/features/manufacturing/components/OrderVariancePanel';
import { MaterialAvailabilityChecker } from '@/features/manufacturing/components/MaterialAvailabilityChecker';

type WarehouseOpt = { id: string; name: string };

type Props = {
  tenantId: string;
  order: ProductionOrder;
  bom: BillOfMaterials | null;
  initialIssues: MaterialIssue[];
  initialReceipts: ProductionReceipt[];
  warehouses: WarehouseOpt[];
};

const ORDER_STATUS_LABEL: Record<ProductionOrderStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' }> = {
  draft:       { label: 'پیش‌نویس',     variant: 'default' },
  in_progress: { label: 'در حال تولید', variant: 'info' },
  completed:   { label: 'تکمیل‌شده',    variant: 'success' },
  cancelled:   { label: 'لغو شده',      variant: 'danger' },
};

const ISSUE_STATUS_LABEL: Record<MaterialIssueStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' }> = {
  draft:     { label: 'پیش‌نویس', variant: 'default' },
  posted:    { label: 'ثبت‌شده',   variant: 'success' },
  cancelled: { label: 'لغو شده',   variant: 'danger' },
};

const RECEIPT_STATUS_LABEL: Record<ProductionReceiptStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' }> = {
  draft:     { label: 'پیش‌نویس', variant: 'default' },
  posted:    { label: 'ثبت‌شده',   variant: 'success' },
  cancelled: { label: 'لغو شده',   variant: 'danger' },
};

export function OrderDetailClient({ tenantId, order, bom, initialIssues, initialReceipts, warehouses }: Props) {
  const router = useRouter();
  const [issues, setIssues] = useState(initialIssues);
  const [receipts, setReceipts] = useState(initialReceipts);
  // پس از router.refresh (ثبت دائم/لغو/برگشت) داده‌ی تازه‌ی سرور جایگزین فهرست محلی شود
  const [prevInitial, setPrevInitial] = useState({ issues: initialIssues, receipts: initialReceipts });
  if (prevInitial.issues !== initialIssues || prevInitial.receipts !== initialReceipts) {
    setPrevInitial({ issues: initialIssues, receipts: initialReceipts });
    setIssues(initialIssues);
    setReceipts(initialReceipts);
  }
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const [showIssueForm, setShowIssueForm] = useState(false);
  const [showReceiptForm, setShowReceiptForm] = useState(false);

  const canEdit = order.status === 'draft' || order.status === 'in_progress';

  function reload() {
    router.refresh();
  }

  function doStart() {
    startTransition(async () => {
      const r = await startOrderAction(tenantId, order.id);
      if (r.status === 'error') setMsg({ type: 'error', text: r.message });
      else reload();
    });
  }

  async function doCancel() {
    if (!await confirmAction('این سفارش لغو شود؟')) return;
    startTransition(async () => {
      const r = await cancelOrderAction(tenantId, order.id);
      if (r.status === 'error') setMsg({ type: 'error', text: r.message });
      else reload();
    });
  }

  async function doComplete() {
    if (!await confirmAction('این سفارش به‌عنوان تکمیل‌شده ثبت شود؟ پس از این، تغییر در آن امکان‌پذیر نیست.')) return;
    startTransition(async () => {
      const r = await completeOrderAction(tenantId, order.id);
      if (r.status === 'error') setMsg({ type: 'error', text: r.message });
      else reload();
    });
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold tabular-nums">{order.order_no}</h1>
            <Badge variant={ORDER_STATUS_LABEL[order.status].variant} size="sm">
              {ORDER_STATUS_LABEL[order.status].label}
            </Badge>
          </div>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            <span className="font-medium text-[var(--text-secondary)]">{order.product_name}</span>
            <span className="tabular-nums text-xs ms-1">({order.product_code})</span>
            {' • '}
            فرمول: <span className="tabular-nums">{order.bom_code}</span>
          </p>
        </div>
        <div className="flex gap-2">
          {order.status === 'draft' && (
            <Button size="sm" onClick={doStart} loading={pending} iconStart={<Play size={13} />}>
              شروع تولید
            </Button>
          )}
          {order.status === 'in_progress' && Number(order.produced_quantity) > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={doComplete}
              loading={pending}
              iconStart={<CheckCircle2 size={13} />}
            >
              تکمیل سفارش
            </Button>
          )}
          {canEdit && (
            <Button variant="ghost" size="sm" onClick={doCancel} loading={pending} iconStart={<X size={13} />}>
              لغو
            </Button>
          )}
        </div>
      </div>

      {msg && (
        <Alert variant={msg.type === 'success' ? 'success' : 'danger'}>{msg.text}</Alert>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">برنامه‌ریزی</p>
            <p className="text-lg font-bold tabular-nums mt-1">{formatNumber(order.planned_quantity)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">تولیدشده</p>
            <p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-success)]">
              {formatNumber(order.produced_quantity)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">ضایعات</p>
            <p className="text-lg font-bold tabular-nums mt-1 text-[var(--brand-danger)]">
              {formatNumber(order.wasted_quantity)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)]">بهای واحد</p>
            <p className="text-lg font-bold tabular-nums mt-1">
              {Number(order.unit_cost) > 0 ? formatNumber(order.unit_cost) : '—'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* بهای تمام‌شده: مواد + سربار + دستمزد */}
      <OrderCostingPanel tenantId={tenantId} order={order} />

      {/* ردیابی بها: مواد از انبار، دستمزد/سربار از تولید، تخصیص به رسیدها */}
      <CostTracePanel tenantId={tenantId} orderId={order.id}
        version={[...issues.map((m) => m.status), ...receipts.map((r) => r.status), order.status].join('|')} />

      {/* تحلیل انحراف: برنامه‌ریزی در برابر واقعی */}
      <OrderVariancePanel tenantId={tenantId} orderId={order.id} />

      {/* Dates */}
      {(order.planned_start_date || order.actual_start_date) && (
        <Card>
          <CardContent className="p-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">شروع برنامه‌ریزی‌شده</p>
              <p className="mt-1">{order.planned_start_date ? formatDate(order.planned_start_date) : '—'}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">پایان برنامه‌ریزی‌شده</p>
              <p className="mt-1">{order.planned_end_date ? formatDate(order.planned_end_date) : '—'}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">شروع واقعی</p>
              <p className="mt-1">{order.actual_start_date ? formatDate(order.actual_start_date) : '—'}</p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-tertiary)]">پایان واقعی</p>
              <p className="mt-1">{order.actual_end_date ? formatDate(order.actual_end_date) : '—'}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* اسناد پیشین (پیش از قواعد مالکیت بها) که اثر انباری نداشتند */}
      <LegacyDocsNotice tenantId={tenantId} orderId={order.id}
        count={issues.filter((m) => m.is_legacy && m.status === 'posted' && !m.inventory_transaction_id).length
          + receipts.filter((r) => r.is_legacy && r.status === 'posted' && !r.inventory_transaction_id).length}
        onDone={() => router.refresh()} />

      {/* کفایت مواد برای همین سفارش: انبار مبدأ و مقدار برنامه‌ریزی‌شده */}
      {canEdit && order.bom_id && (
        <MaterialAvailabilityChecker tenantId={tenantId} bomId={order.bom_id} warehouses={warehouses}
          defaultWarehouseId={order.source_warehouse_id} defaultQuantity={order.planned_quantity}
          hint="مواد این سفارش (به واحد اصلی) با موجودی انبار مبدأ سفارش مقایسه می‌شود" />
      )}

      {/* Material Issues */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <ArrowLeftRight size={16} />
              حواله‌های مصرف
            </h2>
            {canEdit && bom && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowIssueForm((v) => !v)}
                iconStart={showIssueForm ? undefined : <Plus size={13} />}
              >
                {showIssueForm ? 'بستن' : 'حواله جدید'}
              </Button>
            )}
          </div>

          {showIssueForm && bom && (
            <NewIssueForm
              tenantId={tenantId}
              orderId={order.id}
              warehouses={warehouses}
              defaultWarehouseId={order.source_warehouse_id}
              onCreated={(m) => {
                setIssues((prev) => [m, ...prev]);
                setShowIssueForm(false);
                setMsg({ type: 'success', text: `حواله ${m.issue_no} ایجاد شد` });
              }}
            />
          )}

          {issues.length === 0 ? (
            <p className="text-sm text-[var(--text-tertiary)] text-center py-6">
              هنوز حواله مصرفی ثبت نشده است
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {issues.map((m) => (
                <IssueRow
                  key={m.id}
                  tenantId={tenantId}
                  issue={m}
                  onChanged={() => router.refresh()}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* برگشت مواد مصرف‌نشده به انبار (با بهای خروج اصلی) */}
      <MaterialReturnsPanel tenantId={tenantId} orderId={order.id} canEdit={canEdit} onChanged={() => router.refresh()} />

      {/* Production Receipts */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <PackageCheck size={16} />
              رسیدهای تولید
            </h2>
            {canEdit && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setShowReceiptForm((v) => !v)}
                iconStart={showReceiptForm ? undefined : <Plus size={13} />}
              >
                {showReceiptForm ? 'بستن' : 'رسید جدید'}
              </Button>
            )}
          </div>

          {showReceiptForm && (
            <NewReceiptForm
              tenantId={tenantId}
              orderId={order.id}
              warehouses={warehouses}
              defaultWarehouseId={order.destination_warehouse_id}
              onCreated={(r) => {
                setReceipts((prev) => [r, ...prev]);
                setShowReceiptForm(false);
                setMsg({ type: 'success', text: `رسید ${r.receipt_no} ایجاد شد` });
              }}
            />
          )}

          {receipts.length === 0 ? (
            <p className="text-sm text-[var(--text-tertiary)] text-center py-6">
              هنوز رسید تولیدی ثبت نشده است
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {receipts.map((r) => (
                <ReceiptRow
                  key={r.id}
                  tenantId={tenantId}
                  receipt={r}
                  onChanged={() => router.refresh()}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {order.notes && (
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-tertiary)] mb-1">یادداشت</p>
            <p className="text-sm">{order.notes}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

function WarehouseSelect({ value, onChange, warehouses, label }: { value: string; onChange: (v: string) => void; warehouses: WarehouseOpt[]; label: string }) {
  return (
    <FormField label={label} required>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}
        className="w-full h-9 px-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm">
        {!value && <option value="">انتخاب انبار…</option>}
        {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
      </select>
    </FormField>
  );
}

function NewIssueForm({
  tenantId, orderId, warehouses, defaultWarehouseId, onCreated,
}: {
  tenantId: string;
  orderId: string;
  warehouses: WarehouseOpt[];
  defaultWarehouseId: string | null;
  onCreated: (m: MaterialIssue) => void;
}) {
  // پیش‌فرض: باقی‌مانده‌ی نیاز = نیاز فرمول × مقدار سفارش − حواله‌شده + برگشتی (جلوگیری از حواله‌ی تکراری)
  const [items, setItems] = useState<{
    product_id: string; product_code: string; product_name: string; unit: string; unit_id: string | null;
    required: string; issued: string; quantity: string; include: boolean;
  }[] | null>(null);
  const [warehouseId, setWarehouseId] = useState(defaultWarehouseId ?? '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    remainingMaterialsAction(tenantId, orderId).then((r) => {
      if (r.status === 'error') return setError(r.message);
      setItems(r.data.map((m) => ({
        product_id: m.product_id, product_code: m.product_code, product_name: m.product_name, unit: m.unit, unit_id: m.unit_id,
        required: m.required, issued: m.issued, quantity: m.remaining, include: Number(m.remaining) > 0,
      })));
    });
  }, [tenantId, orderId]);

  function update(idx: number, patch: Partial<NonNullable<typeof items>[0]>) {
    setItems((prev) => prev && prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  function submit() {
    setError(null);
    if (!warehouseId) return setError('انبار حواله را انتخاب کنید');
    const selected = (items ?? []).filter((it) => it.include && Number(it.quantity) > 0);
    if (selected.length === 0) {
      setError('حداقل یک ماده با مقدار بیش از صفر برای حواله انتخاب کنید');
      return;
    }
    startTransition(async () => {
      const r = await createIssueAction(tenantId, {
        production_order_id: orderId,
        warehouse_id: warehouseId,
        notes: notes.trim() || undefined,
        items: selected.map((it) => ({ product_id: it.product_id, quantity: it.quantity, unit: it.unit, unit_id: it.unit_id, notes: '' })),
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      onCreated(r.data);
    });
  }

  return (
    <div className="mt-3 rounded-md border border-[var(--border-secondary)] bg-[var(--bg-secondary)] p-4 space-y-3">
      <p className="text-xs text-[var(--text-tertiary)]">
        مقدار پیش‌فرض هر ماده = باقی‌مانده‌ی نیاز این سفارش (نیاز فرمول منهای حواله‌های قبلی به‌علاوه‌ی برگشتی). می‌توانید ویرایش کنید.
        بهای مواد هنگام ثبت دائم حواله از انبار تعیین می‌شود (بهای واقعی گردش موجودی؛ ورود دستی ندارد).
      </p>
      <div className="max-w-xs">
        <WarehouseSelect label="انبار مبدأ حواله" value={warehouseId} onChange={setWarehouseId} warehouses={warehouses} />
      </div>
      {items === null ? (
        <p className="text-sm text-[var(--text-tertiary)]">در حال محاسبه‌ی نیاز…</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-xs text-[var(--text-tertiary)]">
            <tr>
              <th className="text-right font-medium pb-2 w-10"></th>
              <th className="text-right font-medium pb-2">ماده</th>
              <th className="text-end font-medium pb-2">نیاز سفارش</th>
              <th className="text-end font-medium pb-2">حواله‌شده</th>
              <th className="text-end font-medium pb-2 w-32">مقدار این حواله</th>
              <th className="text-right font-medium pb-2 ps-2">واحد</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, idx) => (
              <tr key={it.product_id} className="border-t border-[var(--border-secondary)]">
                <td className="py-2">
                  <input type="checkbox" checked={it.include} onChange={(e) => update(idx, { include: e.target.checked })}
                    className="h-4 w-4 accent-[var(--brand-primary)]" aria-label={`انتخاب ${it.product_name}`} />
                </td>
                <td className="py-2">
                  <div className="text-sm font-medium">{it.product_name}</div>
                  <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{it.product_code}</div>
                </td>
                <td className="py-2 text-end tabular-nums">{formatNumber(it.required)}</td>
                <td className="py-2 text-end tabular-nums">{formatNumber(it.issued)}</td>
                <td className="py-2">
                  <Input type="number" value={it.quantity} onChange={(e) => update(idx, { quantity: e.target.value })}
                    dir="ltr" min={0} step="0.0001" disabled={!it.include} aria-label={`مقدار ${it.product_name}`} />
                </td>
                <td className="py-2 ps-2 text-xs">{it.unit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <FormField label="یادداشت">
        <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
      </FormField>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex justify-end">
        <Button size="sm" onClick={submit} loading={pending} disabled={items === null}>ایجاد حواله</Button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

function IssueRow({
  tenantId, issue, onChanged,
}: {
  tenantId: string;
  issue: MaterialIssue;
  onChanged: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [rowError, setRowError] = useState<string | null>(null);

  async function doPost() {
    if (!await confirmAction(`حواله ${issue.issue_no} ثبت دائم شود؟ پس از ثبت قابل بازگشت نیست.`)) return;
    startTransition(async () => {
      const r = await postIssueAction(tenantId, issue.id);
      if (r.status === 'error') {
        setRowError(r.message);
        return;
      }
      onChanged();
    });
  }

  async function doCancel() {
    if (!await confirmAction(`حواله ${issue.issue_no} لغو شود؟`)) return;
    startTransition(async () => {
      const r = await cancelIssueAction(tenantId, issue.id);
      if (r.status === 'error') {
        setRowError(r.message);
        return;
      }
      onChanged();
    });
  }

  async function doDelete() {
    if (!await confirmAction('این حواله حذف شود؟')) return;
    startTransition(async () => {
      const r = await deleteIssueAction(tenantId, issue.id);
      if (r.status === 'error') {
        setRowError(r.message);
        return;
      }
      onChanged();
    });
  }

  return (
    <div className="rounded-md border border-[var(--border-secondary)] p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs tabular-nums">{issue.issue_no}</span>
          <Badge variant={ISSUE_STATUS_LABEL[issue.status].variant} size="sm">
            {ISSUE_STATUS_LABEL[issue.status].label}
          </Badge>
          <span className="text-xs text-[var(--text-tertiary)]">{formatDate(issue.issue_date)}</span>
          {issue.is_legacy && <Badge variant="default" size="sm">قدیمی — بهای دستی</Badge>}
          {issue.inventory_transaction_id && (
            <Link className="text-xs hover:underline" href={`/tenants/${tenantId}/inventory/documents/${issue.inventory_transaction_id}`}>سند انبار</Link>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm tabular-nums">
            {toFa(issue.items.length)} ماده • {issue.status === 'draft' ? 'بها پس از ثبت (از انبار)' : `${formatNumber(issue.total_cost)} ریال`}
          </span>
          {issue.status === 'draft' && (
            <div className="flex gap-1">
              <Button size="sm" onClick={doPost} loading={pending} iconStart={<Send size={11} />}>
                ثبت دائم
              </Button>
              <Button variant="ghost" size="sm" onClick={doDelete} loading={pending}>
                حذف
              </Button>
            </div>
          )}
          {issue.status === 'posted' && !issue.is_legacy && (
            <Button variant="ghost" size="sm" onClick={doCancel} loading={pending}>
              لغو
            </Button>
          )}
        </div>
      </div>
      {issue.items.length > 0 && (
        <div className="mt-2 pt-2 border-t border-[var(--border-secondary)] text-xs text-[var(--text-tertiary)]">
          {issue.items.map((it) => (
            <span key={it.id} className="me-3">
              {it.product_name}: {formatNumber(it.quantity)} {it.unit}
            </span>
          ))}
        </div>
      )}
      {rowError && <Alert variant="danger" className="mt-2">{rowError}</Alert>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

function NewReceiptForm({
  tenantId, orderId, warehouses, defaultWarehouseId, onCreated,
}: {
  tenantId: string;
  orderId: string;
  warehouses: WarehouseOpt[];
  defaultWarehouseId: string | null;
  onCreated: (r: ProductionReceipt) => void;
}) {
  const [warehouseId, setWarehouseId] = useState(defaultWarehouseId ?? '');
  const [quantity, setQuantity] = useState('');
  const [wasted, setWasted] = useState('0');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    setError(null);
    if (!quantity.trim() || Number(quantity) <= 0) {
      setError('مقدار تولیدشده باید بزرگ‌تر از صفر باشد');
      return;
    }
    if (!warehouseId) {
      setError('انبار مقصد محصول را انتخاب کنید');
      return;
    }
    startTransition(async () => {
      const r = await createReceiptAction(tenantId, {
        production_order_id: orderId,
        warehouse_id: warehouseId,
        quantity: quantity.trim(),
        wasted_quantity: wasted.trim() || '0',
        notes: notes.trim() || undefined,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      onCreated(r.data);
    });
  }

  return (
    <div className="mt-3 rounded-md border border-[var(--border-secondary)] bg-[var(--bg-secondary)] p-4 space-y-3">
      <div className="max-w-xs">
        <WarehouseSelect label="انبار مقصد محصول" value={warehouseId} onChange={setWarehouseId} warehouses={warehouses} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <FormField label="مقدار تولیدشده" required>
          <Input
            type="number"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            dir="ltr"
            min={0}
            step="0.0001"
            required
          />
        </FormField>
        <FormField label="مقدار ضایعات">
          <Input
            type="number"
            value={wasted}
            onChange={(e) => setWasted(e.target.value)}
            dir="ltr"
            min={0}
            step="0.0001"
          />
        </FormField>
      </div>
      <FormField label="یادداشت">
        <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
      </FormField>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex justify-end">
        <Button size="sm" onClick={submit} loading={pending}>ایجاد رسید</Button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

function ReceiptRow({
  tenantId, receipt, onChanged,
}: {
  tenantId: string;
  receipt: ProductionReceipt;
  onChanged: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [rowError, setRowError] = useState<string | null>(null);

  async function doPost() {
    if (!await confirmAction(`رسید ${receipt.receipt_no} ثبت دائم شود؟`)) return;
    startTransition(async () => {
      const r = await postReceiptAction(tenantId, receipt.id);
      if (r.status === 'error') {
        setRowError(r.message);
        return;
      }
      onChanged();
    });
  }

  async function doCancel() {
    if (!await confirmAction(`رسید ${receipt.receipt_no} لغو شود؟`)) return;
    startTransition(async () => {
      const r = await cancelReceiptAction(tenantId, receipt.id);
      if (r.status === 'error') {
        setRowError(r.message);
        return;
      }
      onChanged();
    });
  }

  return (
    <div className="rounded-md border border-[var(--border-secondary)] p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs tabular-nums">{receipt.receipt_no}</span>
          <Badge variant={RECEIPT_STATUS_LABEL[receipt.status].variant} size="sm">
            {RECEIPT_STATUS_LABEL[receipt.status].label}
          </Badge>
          <span className="text-xs text-[var(--text-tertiary)]">{formatDate(receipt.receipt_date)}</span>
          {receipt.is_legacy && <Badge variant="default" size="sm">قدیمی — بهای دستی</Badge>}
          {receipt.inventory_transaction_id && (
            <Link className="text-xs hover:underline" href={`/tenants/${tenantId}/inventory/documents/${receipt.inventory_transaction_id}`}>سند انبار</Link>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm tabular-nums">
            {formatNumber(receipt.quantity)}
            {Number(receipt.wasted_quantity) > 0 && (
              <span className="text-xs text-[var(--brand-danger)] ms-1">
                + {formatNumber(receipt.wasted_quantity)} ضایعات
              </span>
            )}
            {Number(receipt.unit_cost) > 0 && (
              <span className="text-xs text-[var(--text-tertiary)] ms-2">
                واحد: {formatNumber(receipt.unit_cost)}
              </span>
            )}
          </span>
          {receipt.status === 'draft' && (
            <Button size="sm" onClick={doPost} loading={pending} iconStart={<Send size={11} />}>
              ثبت دائم
            </Button>
          )}
          {receipt.status === 'posted' && !receipt.is_legacy && (
            <Button variant="ghost" size="sm" onClick={doCancel} loading={pending}>
              لغو
            </Button>
          )}
        </div>
      </div>
      {rowError && <Alert variant="danger" className="mt-2">{rowError}</Alert>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// اسناد «قدیمی» (پیش از قواعد مالکیت بها) که هیچ اثری در انبار نداشتند: ساخت سند انبار با همان تاریخ
function LegacyDocsNotice({ tenantId, orderId, count, onDone }: { tenantId: string; orderId: string; count: number; onDone: () => void }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (count === 0 && !result) return null;
  const run = () => start(async () => {
    if (!await confirmAction(`برای ${toFa(count)} سند قدیمی این سفارش سند انبار با همان تاریخ ساخته شود؟ موجودی انبار به‌روز می‌شود.`)) return;
    setError(null);
    const r = await convertLegacyAction(tenantId, orderId);
    if (r.status === 'error') return setError(r.message);
    const parts = [`${toFa(r.data.issues)} حواله`, `${toFa(r.data.receipts)} رسید`];
    setResult(`اثر انباری ${parts.join(' و ')} ثبت شد` + (r.data.skipped.length ? `؛ کنار گذاشته (سند حسابداری پیشین دارد): ${r.data.skipped.join('، ')}` : ''));
    onDone();
  });
  return (
    <Alert variant={result ? 'success' : 'warning'}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span>{result ?? `${toFa(count)} سند این سفارش پیش از قواعد جدید بهای تمام‌شده ثبت شده و هیچ اثری در انبار نداشته است.`}</span>
        {!result && <Button size="sm" variant="outline" onClick={run} loading={pending}>ثبت اثر انباری سندهای قدیمی</Button>}
      </div>
      {error && <p className="mt-1 text-sm">{error}</p>}
    </Alert>
  );
}
