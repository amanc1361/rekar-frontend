'use client';

import Link from 'next/link';
import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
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
} from '@/features/manufacturing/actions';
import type {
  ProductionOrder, MaterialIssue, ProductionReceipt,
  BillOfMaterials, ProductionOrderStatus, MaterialIssueStatus, ProductionReceiptStatus,
} from '@/features/manufacturing/types';
import { CostTracePanel } from '@/features/manufacturing/components/CostTracePanel';
import { MaterialReturnsPanel } from '@/features/manufacturing/components/MaterialReturnsPanel';
import { OrderCostingPanel } from '@/features/manufacturing/components/OrderCostingPanel';
import { OrderVariancePanel } from '@/features/manufacturing/components/OrderVariancePanel';

type Props = {
  tenantId: string;
  order: ProductionOrder;
  bom: BillOfMaterials | null;
  initialIssues: MaterialIssue[];
  initialReceipts: ProductionReceipt[];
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

export function OrderDetailClient({ tenantId, order, bom, initialIssues, initialReceipts }: Props) {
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
              bom={bom}
              plannedQty={order.planned_quantity}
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

function NewIssueForm({
  tenantId, orderId, bom, plannedQty, onCreated,
}: {
  tenantId: string;
  orderId: string;
  bom: BillOfMaterials;
  plannedQty: string;
  onCreated: (m: MaterialIssue) => void;
}) {
  // محاسبه پیش‌فرض مواد بر اساس BOM
  const factor = Number(plannedQty) / Number(bom.output_quantity || 1);
  const defaultItems = bom.items.map((it) => {
    const base = Number(it.quantity) * factor;
    const wastage = 1 + Number(it.wastage_percent || 0) / 100;
    return {
      product_id: it.component_product_id,
      product_code: it.component_code,
      product_name: it.component_name,
      quantity: (base * wastage).toFixed(4),
      unit: it.unit,
      unit_cost: '0',
      include: true,
    };
  });

  const [items, setItems] = useState(defaultItems);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function update(idx: number, patch: Partial<typeof items[0]>) {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  function submit() {
    setError(null);
    const selected = items.filter((it) => it.include && Number(it.quantity) > 0);
    if (selected.length === 0) {
      setError('حداقل یک ماده برای حواله انتخاب کنید');
      return;
    }
    startTransition(async () => {
      const r = await createIssueAction(tenantId, {
        production_order_id: orderId,
        notes: notes.trim() || undefined,
        items: selected.map((it) => ({
          product_id: it.product_id,
          quantity: it.quantity,
          unit: it.unit,
          unit_cost: it.unit_cost,
          notes: '',
        })),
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
        مقادیر بر اساس فرمول و تعداد سفارش به‌صورت پیش‌فرض پر شده‌اند. می‌توانید ویرایش کنید.
        بهای مواد هنگام ثبت دائم حواله از انبار تعیین می‌شود (بهای واقعی گردش موجودی؛ ورود دستی ندارد).
      </p>
      <table className="w-full text-sm">
        <thead className="text-xs text-[var(--text-tertiary)]">
          <tr>
            <th className="text-right font-medium pb-2 w-10"></th>
            <th className="text-right font-medium pb-2">ماده</th>
            <th className="text-end font-medium pb-2 w-32">مقدار</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it, idx) => (
            <tr key={idx} className="border-t border-[var(--border-secondary)]">
              <td className="py-2">
                <input
                  type="checkbox"
                  checked={it.include}
                  onChange={(e) => update(idx, { include: e.target.checked })}
                  className="h-4 w-4 accent-[var(--brand-primary)]"
                />
              </td>
              <td className="py-2">
                <div className="text-sm font-medium">{it.product_name}</div>
                <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{it.product_code}</div>
              </td>
              <td className="py-2">
                <Input
                  type="number"
                  value={it.quantity}
                  onChange={(e) => update(idx, { quantity: e.target.value })}
                  dir="ltr"
                  min={0}
                  step="0.0001"
                  disabled={!it.include}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <FormField label="یادداشت">
        <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
      </FormField>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex justify-end">
        <Button size="sm" onClick={submit} loading={pending}>ایجاد حواله</Button>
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

  async function doPost() {
    if (!await confirmAction(`حواله ${issue.issue_no} ثبت دائم شود؟ پس از ثبت قابل بازگشت نیست.`)) return;
    startTransition(async () => {
      const r = await postIssueAction(tenantId, issue.id);
      if (r.status === 'error') {
        alert(r.message);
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
        alert(r.message);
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
        alert(r.message);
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
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

function NewReceiptForm({
  tenantId, orderId, onCreated,
}: {
  tenantId: string;
  orderId: string;
  onCreated: (r: ProductionReceipt) => void;
}) {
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
    startTransition(async () => {
      const r = await createReceiptAction(tenantId, {
        production_order_id: orderId,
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

  async function doPost() {
    if (!await confirmAction(`رسید ${receipt.receipt_no} ثبت دائم شود؟`)) return;
    startTransition(async () => {
      const r = await postReceiptAction(tenantId, receipt.id);
      if (r.status === 'error') {
        alert(r.message);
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
        alert(r.message);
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
    </div>
  );
}
