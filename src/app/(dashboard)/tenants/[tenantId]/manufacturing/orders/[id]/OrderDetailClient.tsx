'use client';

import Link from 'next/link';
import { OrderSubcontractsPanel } from '@/features/manufacturing/components/OrderSubcontractsPanel';
import { OrderAdvancedCostPanel } from '@/features/manufacturing/components/OrderAdvancedCostPanel';
import { OrderDemandsPanel } from '@/features/manufacturing/components/OrderDemandsPanel';
import { OrderOutputPlanPanel } from '@/features/manufacturing/components/OrderOutputPlanPanel';
import type { OrderOutput } from '@/features/manufacturing/api/outputs';
import { outputPlanAction } from '@/features/manufacturing/actions';
import { OrderStandardCostPanel } from '@/features/manufacturing/components/OrderStandardCostPanel';
import { OrderReworkPanel } from '@/features/manufacturing/components/OrderReworkPanel';
import { OrderOutputSummary } from '@/features/manufacturing/components/OrderOutputSummary';
import { OrderQualityPanel } from '@/features/manufacturing/components/OrderQualityPanel';
import { OrderOperationsPanel } from '@/features/manufacturing/components/OrderOperationsPanel';
import type { ProductionOperation } from '@/features/manufacturing/types/routing';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';
import { OrderWorkflowPanel } from '@/features/manufacturing/components/OrderWorkflowPanel';
import { confirmAction } from '@/components/ui/ConfirmDialog';


import { Fragment, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus, Send, ArrowLeftRight, PackageCheck,
} from 'lucide-react';
import {
  Alert, Badge, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { formatNumber, formatDate, toFa } from '@/lib/utils';
import {
  createIssueAction, postIssueAction, cancelIssueAction, deleteIssueAction,
  createReceiptAction, postReceiptAction, postReceiptWithIssuesAction, receiptCostBreakdownAction, cancelReceiptAction, listProductionCostsAction, addProductionCostAction,
  remainingMaterialsAction, convertLegacyAction, listOperationsAction,
} from '@/features/manufacturing/actions';
import type {
  ProductionOrder, MaterialIssue, ProductionReceipt, ProductionOrderCost,
  BillOfMaterials, ProductionOrderStatus, MaterialIssueStatus, ProductionReceiptStatus,
} from '@/features/manufacturing/types';
import type { ReceiptCostBreakdown } from '@/features/manufacturing/api';
import { CostTracePanel } from '@/features/manufacturing/components/CostTracePanel';
import { MaterialReturnsPanel } from '@/features/manufacturing/components/MaterialReturnsPanel';
import { VariantPicker } from '@/features/inventory/components/VariantPicker';
import type { VariantInfo } from '@/features/inventory/catalog/types';
import { OrderCostingPanel } from '@/features/manufacturing/components/OrderCostingPanel';
import { OrderVariancePanel } from '@/features/manufacturing/components/OrderVariancePanel';
import { OrderMaterialAvailabilityPanel } from '@/features/manufacturing/components/OrderMaterialAvailabilityPanel';
import { ManufacturingTrackingFields, type TrackingValues } from '@/features/manufacturing/components/ManufacturingTrackingFields';

type WarehouseOpt = { id: string; name: string; sale_blocked?: boolean };

type Props = {
  tenantId: string;
  order: ProductionOrder;
  bom: BillOfMaterials | null;
  initialIssues: MaterialIssue[];
  initialReceipts: ProductionReceipt[];
  warehouses: WarehouseOpt[];
};

const ORDER_STATUS_LABEL: Record<ProductionOrderStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' }> = {
  approved: { label: 'تأییدشده', variant: 'info' },
  released: { label: 'آزادشده', variant: 'info' },
  on_hold: { label: 'متوقف', variant: 'warning' },
  closed: { label: 'بسته‌شده', variant: 'success' },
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
  const { can } = usePermissions();
  const canCost = can('prd:cost:read');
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
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [showReceiptForm, setShowReceiptForm] = useState(false);

  const canEdit = ['draft', 'approved', 'released', 'in_progress'].includes(order.status);
  const canOperate = ['released', 'in_progress'].includes(order.status);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start justify-between gap-3">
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
        <OrderWorkflowPanel tenantId={tenantId} order={order} />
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
            {Number(order.estimated_minutes || 0) > 0 && <p className="text-xs mt-1">زمان تخمینی: {formatNumber(order.estimated_minutes || '0')} دقیقه</p>}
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
            <p className="text-xs text-[var(--text-tertiary)]">{canCost ? 'فی' : 'باقی‌مانده'}</p>
            <p className="text-lg font-bold tabular-nums mt-1">
              {canCost ? (Number(order.unit_cost) > 0 ? formatNumber(order.unit_cost) : '—') : formatNumber(Math.max(0, Number(order.planned_quantity) - Number(order.produced_quantity) - Number(order.wasted_quantity)))}
            </p>
          </CardContent>
        </Card>
      </div>

      <OrderOutputSummary tenantId={tenantId} orderId={order.id} revision={receipts.map(r => `${r.id}:${r.status}`).join(",")} />
      <OrderSubcontractsPanel tenantId={tenantId} orderId={order.id} planned={order.planned_quantity} status={order.status} warehouses={warehouses} issues={issues} receipts={receipts} />
      <OrderDemandsPanel tenantId={tenantId} orderId={order.id} status={order.status} revision={receipts.map(r => `${r.id}:${r.status}`).join(",")} />
      <OrderOutputPlanPanel tenantId={tenantId} orderId={order.id} planned={order.planned_quantity} status={order.status} revision={receipts.map(r => `${r.id}:${r.status}`).join(",")} />
      <OrderAdvancedCostPanel tenantId={tenantId} orderId={order.id} status={order.status} />
      <OrderStandardCostPanel tenantId={tenantId} orderId={order.id} productId={order.product_id} bomId={order.bom_id} status={order.status} revision={receipts.map(r => `${r.id}:${r.status}`).join(",")} />
      <OrderReworkPanel tenantId={tenantId} orderId={order.id} planned={order.planned_quantity} status={order.status} />
      <OrderQualityPanel tenantId={tenantId} orderId={order.id} status={order.status} />
      <OrderOperationsPanel tenantId={tenantId} order={order} />

      {/* بهای تمام‌شده: مواد + سربار + دستمزد */}
      {canCost && <OrderCostingPanel tenantId={tenantId} order={order} />}

      {/* ردیابی بها: مواد از انبار، دستمزد/سربار از تولید، تخصیص به رسیدها */}
      {canCost && <CostTracePanel tenantId={tenantId} orderId={order.id}
        version={[...issues.map((m) => m.status), ...receipts.map((r) => r.status), order.status].join('|')} />}

      {/* تحلیل انحراف: برنامه‌ریزی در برابر واقعی */}
      {canCost && <OrderVariancePanel tenantId={tenantId} orderId={order.id} />}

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

      {canEdit && <OrderMaterialAvailabilityPanel tenantId={tenantId} orderId={order.id}
        version={[order.status, order.source_warehouse_id, order.planned_quantity, ...issues.map((m) => m.status)].join('|')} />}

      {/* Material Issues */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <ArrowLeftRight size={16} />
              حواله‌های مصرف
            </h2>
            {canEdit && can('prd:issue:create') && bom && (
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
                  canPost={canOperate && can('prd:issue:post')}
                  canCancel={order.cost_status !== 'final' && can('prd:issue:post')}
                  onChanged={() => router.refresh()}
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* برگشت مواد مصرف‌نشده به انبار (با بهای خروج اصلی) */}
      <MaterialReturnsPanel tenantId={tenantId} orderId={order.id} canEdit={canOperate && can('prd:issue:create')} onChanged={() => router.refresh()} />

      {/* Production Receipts */}
      <Card>
        <CardContent className="p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold flex items-center gap-2">
              <PackageCheck size={16} />
              رسیدهای تولید
            </h2>
            {canEdit && can('prd:receipt:create') && (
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
              defaultVariantId={bom?.output_variant_id || undefined}
              batchModeAvailable={!receipts.some((item) => item.status === 'posted' && item.pricing_mode !== 'receipt') && order.scrap_method !== 'separate'}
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
                  issues={issues.filter((item) => item.status === 'draft')}
                  plannedQuantity={order.planned_quantity}
                  sourceWarehouseId={order.source_warehouse_id}
                  warehouses={warehouses}
                  batchModeAvailable={!receipts.some((item) => item.status === 'posted' && item.pricing_mode !== 'receipt') && order.scrap_method !== 'separate'}
                  canPost={canOperate && can('prd:receipt:post')}
                  canCancel={order.cost_status !== 'final' && can('prd:receipt:post')}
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
  tenantId, orderId, warehouses, defaultWarehouseId, suggestedUnits, plannedQuantity, onCreated,
}: {
  tenantId: string;
  orderId: string;
  warehouses: WarehouseOpt[];
  defaultWarehouseId: string | null;
  suggestedUnits?: number;
  plannedQuantity?: string;
  onCreated: (m: MaterialIssue) => void;
}) {
  const { can } = usePermissions();
  const [operations, setOperations] = useState<ProductionOperation[]>([]);
  const [operationId, setOperationId] = useState('');
  useEffect(() => { if (can('prd:operation:read')) listOperationsAction(tenantId, orderId).then((r) => { if (r.status === 'success') setOperations(r.data); }); }, [tenantId, orderId, can]);
  // پیش‌فرض: باقی‌مانده‌ی نیاز = نیاز فرمول × مقدار سفارش − حواله‌شده + برگشتی (جلوگیری از حواله‌ی تکراری)
  const [items, setItems] = useState<{
    variant_id: string; batch_id?: string | null; serials?: string[];
    product_id: string; product_code: string; product_name: string; unit: string; unit_id: string | null;
    required: string; issued: string; suggested: string; quantity: string; include: boolean;
  }[] | null>(null);
  const [warehouseId, setWarehouseId] = useState(defaultWarehouseId ?? '');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    remainingMaterialsAction(tenantId, orderId).then((r) => {
      if (r.status === 'error') return setError(r.message);
      setItems(r.data.map((m) => ({
        variant_id: m.variant_id, product_id: m.product_id, product_code: m.product_code, product_name: m.product_name, unit: m.unit, unit_id: m.unit_id,
        required: m.required, issued: m.issued,
        suggested: suggestedUnits !== undefined && Number(plannedQuantity) > 0 ? String(Math.round(Number(m.required) * suggestedUnits / Number(plannedQuantity) * 10000) / 10000) : m.remaining,
        quantity: suggestedUnits !== undefined && Number(plannedQuantity) > 0 ? String(Math.round(Number(m.required) * suggestedUnits / Number(plannedQuantity) * 10000) / 10000) : m.remaining,
        include: suggestedUnits !== undefined ? Number(m.required) > 0 : Number(m.remaining) > 0,
      })));
    });
  }, [tenantId, orderId, suggestedUnits, plannedQuantity]);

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
        operation_id: operationId || undefined,
        warehouse_id: warehouseId,
        notes: notes.trim() || undefined,
        items: selected.map((it) => ({ variant_id: it.variant_id, batch_id: it.batch_id, serials: (it.serials || []).map((s) => s.trim()).filter(Boolean), product_id: it.product_id, quantity: it.quantity, unit: it.unit, unit_id: it.unit_id, notes: '' })),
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
        {suggestedUnits === undefined ? 'مقدار پیش‌فرض هر ماده = باقی‌مانده‌ی نیاز این سفارش.' : 'مقدار پیشنهادی بر اساس مجموع خروجی همین رسید و فرمول دستور است. مقدار واقعی را پیش از ثبت اصلاح کنید.'}
        بهای مواد هنگام ثبت دائم حواله از انبار تعیین می‌شود (بهای واقعی گردش موجودی؛ ورود دستی ندارد).
      </p>
      {operations.length > 0 && <FormField label="انتساب مصرف"><select aria-label="انتساب مصرف" className="w-full h-10 border border-[var(--border-primary)] bg-[var(--bg-primary)] rounded-md px-2 text-sm" value={operationId} onChange={(e) => setOperationId(e.target.value)}><option value="">کل دستور تولید</option>{operations.filter((op) => op.status === 'in_progress' && op.step.consumption_scope === 'operation').map((op) => <option key={op.id} value={op.id}>{op.step.name}</option>)}</select></FormField>}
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
              <th className="text-end font-medium pb-2">{suggestedUnits === undefined ? 'نیاز سفارش' : 'پیشنهاد رسید'}</th>
              <th className="text-end font-medium pb-2">{suggestedUnits === undefined ? 'حواله‌شده' : 'اختلاف'}</th>
              <th className="text-end font-medium pb-2 w-32">مقدار این حواله</th>
              <th className="text-right font-medium pb-2 ps-2">واحد</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it, idx) => (
              <Fragment key={`${it.variant_id}-${idx}`}><tr className="border-t border-[var(--border-secondary)]">
                <td className="py-2">
                  <input type="checkbox" checked={it.include} onChange={(e) => update(idx, { include: e.target.checked })}
                    className="h-4 w-4 accent-[var(--brand-primary)]" aria-label={`انتخاب ${it.product_name}`} />
                </td>
                <td className="py-2">
                  <div className="text-sm font-medium">{it.product_name}</div>
                  <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{it.product_code}</div>
                </td>
                <td className="py-2 text-end tabular-nums">{formatNumber(suggestedUnits === undefined ? it.required : it.suggested)}</td>
                <td className="py-2 text-end tabular-nums">{formatNumber(suggestedUnits === undefined ? it.issued : String(Number(it.quantity || 0) - Number(it.suggested)))}</td>
                <td className="py-2">
                  <Input type="number" value={it.quantity} onChange={(e) => update(idx, { quantity: e.target.value })}
                    dir="ltr" min={0} step="0.0001" disabled={!it.include} aria-label={`مقدار ${it.product_name}`} />
                </td>
                <td className="py-2 ps-2 text-xs">{it.unit}</td>
              </tr>{it.include && <tr><td colSpan={6} className="pb-3"><ManufacturingTrackingFields tenantId={tenantId} variantId={it.variant_id} warehouseId={warehouseId || undefined} receipt={false} value={it} onChange={(patch) => update(idx, patch)} /></td></tr>}</Fragment>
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
  tenantId, issue, onChanged, canPost, canCancel,
}: {
  tenantId: string;
  issue: MaterialIssue;
  onChanged: () => void;
  canPost: boolean;
  canCancel: boolean;
}) {
  const { can } = usePermissions();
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
            {toFa(issue.items.length)} ماده {can('prd:cost:read') && <>• {issue.status === 'draft' ? 'بها پس از ثبت (از انبار)' : `${formatNumber(issue.total_cost)} ریال`}</>}
          </span>
          {canPost && issue.status === 'draft' && (
            <div className="flex gap-1">
              <Button size="sm" onClick={doPost} loading={pending} iconStart={<Send size={11} />}>
                ثبت دائم
              </Button>
              <Button disabled={!can('prd:issue:create')} variant="ghost" size="sm" onClick={doDelete} loading={pending}>
                حذف
              </Button>
            </div>
          )}
          {canCancel && issue.status === 'posted' && !issue.is_legacy && (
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
  tenantId, orderId, warehouses, defaultWarehouseId, defaultVariantId, batchModeAvailable, onCreated,
}: {
  tenantId: string;
  orderId: string;
  warehouses: WarehouseOpt[];
  defaultWarehouseId: string | null;
  defaultVariantId?: string;
  batchModeAvailable: boolean;
  onCreated: (r: ProductionReceipt) => void;
}) {
  const { can } = usePermissions();
  const [outputKind, setOutputKind] = useState<'healthy' | 'defective'>('healthy');
  const [defectType, setDefectType] = useState<'reworkable' | 'irreparable'>('reworkable');
  const [defectReason, setDefectReason] = useState('');
  const [defectiveQuantity, setDefectiveQuantity] = useState('0');
  const [defectiveWarehouse, setDefectiveWarehouse] = useState('');
  const [actualMinutes, setActualMinutes] = useState('');
  const [defectValuation, setDefectValuation] = useState<'full' | 'recoverable'>('full');
  const [defectRecoveryValue, setDefectRecoveryValue] = useState('');
  const [warehouseId, setWarehouseId] = useState(defaultWarehouseId ?? '');
  const [outputs, setOutputs] = useState<OrderOutput[]>([]);
  const [outputId, setOutputId] = useState('');
  const [outputsReady, setOutputsReady] = useState(false);
  useEffect(() => { let active = true; outputPlanAction(tenantId, orderId).then(r => { if (!active) return; if (r.status === 'error') setError(r.message); else { setOutputs(r.data.rows); setOutputId(r.data.rows.find(x => x.role === 'main')?.id || ''); setOutputsReady(true); } }); return () => { active = false; }; }, [tenantId, orderId]);
  const receiptVariant = outputs.find(x => x.id === outputId)?.variant_id || defaultVariantId;
  const [tracking, setTracking] = useState<TrackingValues>({});
  const [defectTracking, setDefectTracking] = useState<TrackingValues>({});
  const [quantity, setQuantity] = useState('');
  const [wasted, setWasted] = useState('0');
  const [scrapValuation, setScrapValuation] = useState<'absorb' | 'recoverable'>('absorb');
  const [scrapVariant, setScrapVariant] = useState<VariantInfo | null>(null);
  const [scrapWarehouse, setScrapWarehouse] = useState('');
  const [scrapRecoveryValue, setScrapRecoveryValue] = useState('');
  const [notes, setNotes] = useState('');
  const [overproductionReason, setOverproductionReason] = useState('');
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
    const hasDefect = outputKind === 'defective' || Number(defectiveQuantity) > 0;
    if (!batchModeAvailable && (Number(defectiveQuantity) > 0 || scrapValuation === 'recoverable' || defectValuation === 'recoverable')) { setError('این دستور با بهای تجمیعی یا روش جداگانه ضایعات ساخته شده و خروجی ترکیبی/بازیافتنی به بهای مستقل رسید نیاز دارد'); return; }
    const targetDefectWarehouse = outputKind === 'defective' ? warehouseId : defectiveWarehouse;
    if (hasDefect && (!targetDefectWarehouse || !warehouses.find((item) => item.id === targetDefectWarehouse)?.sale_blocked || !defectReason.trim())) {
      setError('برای معیوب، علت و انبار فعال با فروش مسدود را انتخاب کنید'); return;
    }
    if (Number(defectiveQuantity) > 0 && (outputKind !== 'healthy' || warehouseId === defectiveWarehouse)) {
      setError('انبار سالم و معیوب باید متفاوت باشند'); return;
    }
    if (actualMinutes.trim() && (Number(actualMinutes) < 0 || !Number.isFinite(Number(actualMinutes)))) { setError('زمان واقعی نامعتبر است'); return; }
    if (scrapValuation === 'recoverable' && (Number(wasted) <= 0 || !scrapVariant || scrapVariant.tracking_type !== 'none' || !scrapWarehouse || Number(scrapRecoveryValue) <= 0)) {
      setError('برای بازیافت ضایعات، مقدار، کالای بدون بچ/سریال، انبار و ارزش بازیافت را وارد کنید');
      return;
    }
    if (hasDefect && defectValuation === 'recoverable' && (!Number.isFinite(Number(defectRecoveryValue)) || Number(defectRecoveryValue) <= 0)) {
      setError('ارزش کل قابل‌بازیافت محصول معیوب را وارد کنید');
      return;
    }
    startTransition(async () => {
      const r = await createReceiptAction(tenantId, {
        scrap_valuation_method: scrapValuation, scrap_variant_id: scrapValuation === 'recoverable' ? scrapVariant?.variant_id : undefined,
        scrap_warehouse_id: scrapValuation === 'recoverable' ? scrapWarehouse : undefined,
        scrap_recovery_value: scrapValuation === 'recoverable' ? scrapRecoveryValue : '0',
        production_order_id: orderId,
        output_kind: outputKind, defect_type: hasDefect ? defectType : '', defect_reason: hasDefect ? defectReason.trim() : '',
        defect_recovery_value: hasDefect && defectValuation === 'recoverable' ? defectRecoveryValue : undefined,
        defective_quantity: outputKind === 'healthy' ? defectiveQuantity : '0', defective_warehouse_id: outputKind === 'healthy' && Number(defectiveQuantity) > 0 ? defectiveWarehouse : undefined, actual_minutes: actualMinutes.trim() || undefined,
        defective_batch_number: outputKind === 'healthy' && Number(defectiveQuantity) > 0 ? defectTracking.batch_number : undefined, defective_serials: outputKind === 'healthy' && Number(defectiveQuantity) > 0 ? (defectTracking.serials || []).map(s => s.trim()).filter(Boolean) : undefined, defective_production_date: outputKind === 'healthy' && Number(defectiveQuantity) > 0 ? defectTracking.production_date : undefined, defective_expiration_date: outputKind === 'healthy' && Number(defectiveQuantity) > 0 ? defectTracking.expiration_date : undefined,
        ...tracking, order_output_id: outputId || undefined, variant_id: receiptVariant, serials: (tracking.serials || []).map((s) => s.trim()).filter(Boolean),
        warehouse_id: warehouseId,
        quantity: quantity.trim(),
        overproduction_reason: overproductionReason.trim() || undefined,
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
      {outputs.length > 0 && <FormField label="محصول خروجی"><select className="w-full rounded border p-2" value={outputId} onChange={e => { setOutputId(e.target.value); setTracking({}); }}>{outputs.map(x => <option key={x.id} value={x.id}>{x.name} · {x.role === 'main' ? 'اصلی' : x.role === 'joint' ? 'مشترک' : 'فرعی'}</option>)}</select></FormField>}
      {can('prd:defect:record') && <FormField label="نوع محصول دریافتی"><select className="w-full rounded border p-2" value={outputKind} onChange={e => setOutputKind(e.target.value as 'healthy' | 'defective')}><option value="healthy">سالم</option><option value="defective">معیوب</option></select></FormField>}
      {outputKind === 'healthy' && can('prd:defect:record') && <FormField label="تعداد معیوب همین رسید"><Input type="number" min={0} step="0.0001" value={defectiveQuantity} onChange={e => setDefectiveQuantity(e.target.value)} /></FormField>}
      {(outputKind === 'defective' || Number(defectiveQuantity) > 0) && <><p className="text-sm text-[var(--text-tertiary)]">برای معیوب انباری را انتخاب کنید که فروش از آن در تنظیمات انبار مسدود شده باشد. برای خروجی ترکیبی، اطلاعات بچ یا سریال سالم و معیوب را جدا وارد کنید.</p><FormField label="نوع معیوب"><select className="w-full rounded border p-2" value={defectType} onChange={e => setDefectType(e.target.value as 'reworkable' | 'irreparable')}><option value="reworkable">قابل اصلاح</option><option value="irreparable">غیرقابل اصلاح</option></select></FormField><FormField label="علت معیوب"><Input value={defectReason} onChange={e => setDefectReason(e.target.value)} /></FormField><FormField label="ارزش‌گذاری محصول معیوب"><select className="w-full rounded border p-2" value={defectValuation} onChange={e => setDefectValuation(e.target.value as 'full' | 'recoverable')}><option value="full">سهم کامل بهای تولید</option><option value="recoverable">ارزش قابل‌بازیافت؛ مابه‌التفاوت به زیان تولید</option></select></FormField>{defectValuation === 'recoverable' && <FormField label="ارزش کل قابل‌بازیافت معیوب"><Input type="number" min="0" value={defectRecoveryValue} onChange={e => setDefectRecoveryValue(e.target.value)} /></FormField>}</>}
      <div className="max-w-xs">
        <WarehouseSelect label="انبار مقصد محصول" value={warehouseId} onChange={setWarehouseId} warehouses={warehouses} />
      </div>
      {outputKind === 'healthy' && Number(defectiveQuantity) > 0 && <WarehouseSelect label="انبار معیوب با فروش مسدود" value={defectiveWarehouse} onChange={setDefectiveWarehouse} warehouses={warehouses.filter(w => w.sale_blocked)} />}
      {outputKind === 'healthy' && Number(defectiveQuantity) > 0 && <div><p className="text-sm font-medium mb-2">ردیابی بخش معیوب</p><ManufacturingTrackingFields tenantId={tenantId} variantId={receiptVariant} warehouseId={defectiveWarehouse || undefined} receipt value={defectTracking} onChange={patch => setDefectTracking(old => ({...old,...patch}))} /></div>}
      <FormField label="زمان واقعی تولید (دقیقه، اختیاری)"><Input type="number" min={0} step="0.0001" value={actualMinutes} onChange={e => setActualMinutes(e.target.value)} /></FormField>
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
      <ManufacturingTrackingFields tenantId={tenantId} variantId={receiptVariant} warehouseId={warehouseId || undefined} receipt value={tracking} onChange={(patch) => setTracking((old) => ({ ...old, ...patch }))} />
      {Number(wasted) > 0 && <FormField label="ارزش‌گذاری ضایعات"><select className="w-full rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] p-2" value={scrapValuation} onChange={(event) => setScrapValuation(event.target.value as 'absorb' | 'recoverable')}><option value="absorb">غیرقابل‌بازیافت؛ جذب در بهای محصول</option><option value="recoverable">بازیافتنی؛ ورود به انبار با ارزش مشخص</option></select></FormField>}
      {Number(wasted) > 0 && scrapValuation === 'recoverable' && <div className="grid gap-3 sm:grid-cols-2"><FormField label="کالای بازیافتی"><VariantPicker tenantId={tenantId} value={scrapVariant} onChange={setScrapVariant} /></FormField><WarehouseSelect label="انبار ضایعات بازیافتنی" value={scrapWarehouse} onChange={setScrapWarehouse} warehouses={warehouses} /><FormField label="ارزش کل بازیافت"><Input type="number" min="0" value={scrapRecoveryValue} onChange={(event) => setScrapRecoveryValue(event.target.value)} /></FormField></div>}
      <FormField label="یادداشت">
        <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
      </FormField>
      <FormField label="علت تولید بیش از برنامه (فقط در صورت مازاد)">
        <Input value={overproductionReason} onChange={(e) => setOverproductionReason(e.target.value)} />
      </FormField>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="flex justify-end">
        <Button size="sm" onClick={submit} loading={pending} disabled={!outputsReady}>ایجاد رسید</Button>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────

function ReceiptRow({
  tenantId, receipt, issues, plannedQuantity, sourceWarehouseId, warehouses, batchModeAvailable, onChanged, canPost, canCancel,
}: {
  tenantId: string;
  receipt: ProductionReceipt;
  issues: MaterialIssue[];
  plannedQuantity: string;
  sourceWarehouseId: string | null;
  warehouses: WarehouseOpt[];
  batchModeAvailable: boolean;
  onChanged: () => void;
  canPost: boolean;
  canCancel: boolean;
}) {
  const { can } = usePermissions();
  const [pending, startTransition] = useTransition();
  const [rowError, setRowError] = useState<string | null>(null);
  const canReadCost = can('prd:cost:read');
  const [showBatch, setShowBatch] = useState(false);
  const [costRows, setCostRows] = useState<ProductionOrderCost[]>([]);
  const [selectedIssues, setSelectedIssues] = useState<string[]>([]);
  const [localIssues, setLocalIssues] = useState<MaterialIssue[]>([]);
  const [showIssueForm, setShowIssueForm] = useState(false);
  const [selectedCosts, setSelectedCosts] = useState<string[]>([]);
  const [newCostType, setNewCostType] = useState<'labor' | 'overhead'>('labor');
  const [newCostDescription, setNewCostDescription] = useState('');
  const [newCostAmount, setNewCostAmount] = useState('');
  const [breakdown, setBreakdown] = useState<ReceiptCostBreakdown | null>(null);
  useEffect(() => {
    if (receipt.status !== 'posted' || receipt.pricing_mode !== 'receipt' || !canReadCost) return;
    let active = true;
    receiptCostBreakdownAction(tenantId, receipt.id).then((result) => { if (active && result.status === 'success') setBreakdown(result.data); });
    return () => { active = false; };
  }, [tenantId, receipt.id, receipt.status, receipt.pricing_mode, canReadCost]);

  async function addCostToReceipt() {
    if (!newCostDescription.trim() || !Number.isFinite(Number(newCostAmount)) || Number(newCostAmount) <= 0) {
      setRowError('شرح و مبلغ معتبر هزینه را وارد کنید');
      return;
    }
    startTransition(async () => {
      const result = await addProductionCostAction(tenantId, receipt.production_order_id, { receipt_id: receipt.id, cost_type: newCostType, description: newCostDescription.trim(), amount: newCostAmount });
      if (result.status === 'error') { setRowError(result.message); return; }
      setCostRows((prev) => [...prev, result.data]);
      setSelectedCosts((prev) => [...prev, result.data.id]);
      setNewCostDescription('');
      setNewCostAmount('');
      setRowError(null);
    });
  }

  async function openBatch() {
    if (showBatch) { setShowBatch(false); return; }
    const result = await listProductionCostsAction(tenantId, receipt.production_order_id);
    if (result.status === 'error') { setRowError(result.message); return; }
    const available = result.data.filter((item) => !item.receipt_id || item.receipt_id === receipt.id);
    setCostRows(available);
    setSelectedCosts(available.map((item) => item.id));
    setSelectedIssues(issues.map((item) => item.id));
    setShowBatch(true);
  }

  async function doBatchPost() {
    if (!await confirmAction(`حواله‌های انتخابی و رسید ${receipt.receipt_no} در یک عملیات ثبت شوند؟`)) return;
    startTransition(async () => {
      const result = await postReceiptWithIssuesAction(tenantId, receipt.id, selectedIssues, selectedCosts);
      if (result.status === 'error') { setRowError(result.message); return; }
      onChanged();
    });
  }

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
          {receipt.scrap_inventory_transaction_id && <Link className="text-xs hover:underline" href={`/tenants/${tenantId}/inventory/documents/${receipt.scrap_inventory_transaction_id}`}>سند بازیافت</Link>}
          {receipt.defective_inventory_transaction_id && <Link className="text-xs hover:underline" href={`/tenants/${tenantId}/inventory/documents/${receipt.defective_inventory_transaction_id}`}>سند انبار معیوب</Link>}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm tabular-nums">
            {formatNumber(receipt.quantity)}
            {receipt.output_kind === 'defective' && <Badge variant="danger">معیوب · {receipt.defect_type === 'reworkable' ? 'قابل اصلاح' : 'غیرقابل اصلاح'}</Badge>}
            {Number(receipt.defective_quantity || 0) > 0 && <Badge variant="danger">{formatNumber(receipt.defective_quantity || '0')} معیوب</Badge>}
            {Number(receipt.wasted_quantity) > 0 && (
              <span className="text-xs text-[var(--brand-danger)] ms-1">
                + {formatNumber(receipt.wasted_quantity)} ضایعات
              </span>
            )}
            {can('prd:cost:read') && receipt.status === 'posted' && Number(receipt.unit_cost) > 0 && (
              <span className="text-xs text-[var(--text-tertiary)] ms-2">
                فی: {formatNumber(receipt.unit_cost)}
              </span>
            )}
          </span>
          {canPost && receipt.status === 'draft' && batchModeAvailable && can('prd:issue:post') && can('prd:cost:create') && can('prd:cost:read') && (
            <Button size="sm" variant="outline" onClick={openBatch} loading={pending}>ثبت با مصرف و هزینه همین رسید</Button>
          )}
          {canPost && receipt.status === 'draft' && receipt.scrap_valuation_method !== 'recoverable' && !receipt.defect_recovery_value && !Number(receipt.defective_quantity || 0) && (
            <Button size="sm" variant="ghost" onClick={doPost} loading={pending} iconStart={<Send size={11} />}>
              ثبت با بهای تجمیعی دستور
            </Button>
          )}
          {canCancel && receipt.status === 'posted' && !receipt.is_legacy && (
            <Button variant="ghost" size="sm" onClick={doCancel} loading={pending}>
              لغو
            </Button>
          )}
        </div>
      </div>
      {showBatch && <div className="mt-3 space-y-2 rounded-md border border-[var(--border-secondary)] p-3 text-sm">
        <p>حواله‌های پیش‌نویس و هزینه‌های این رسید را انتخاب کنید. بهای مواد از خروج واقعی انبار گرفته می‌شود.</p>
        {[...issues, ...localIssues.filter((item) => !issues.some((existing) => existing.id === item.id))].map((item) => <label key={item.id} className="flex items-center gap-2"><input type="checkbox" checked={selectedIssues.includes(item.id)} onChange={(event) => setSelectedIssues((prev) => event.target.checked ? [...prev, item.id] : prev.filter((id) => id !== item.id))} />حواله {item.issue_no}</label>)}
        {can('prd:issue:create') && <Button size="sm" variant="ghost" onClick={() => setShowIssueForm((value) => !value)}>{showIssueForm ? 'بستن فرم مواد' : 'افزودن مصرف مواد همین رسید'}</Button>}
        {showIssueForm && <NewIssueForm tenantId={tenantId} orderId={receipt.production_order_id} warehouses={warehouses} defaultWarehouseId={sourceWarehouseId} suggestedUnits={Number(receipt.quantity) + Number(receipt.defective_quantity || 0) + Number(receipt.wasted_quantity)} plannedQuantity={plannedQuantity} onCreated={(item) => { setLocalIssues((prev) => [...prev, item]); setSelectedIssues((prev) => [...prev, item.id]); setShowIssueForm(false); }} />}
        {costRows.map((item) => <label key={item.id} className="flex items-center gap-2"><input type="checkbox" checked={selectedCosts.includes(item.id)} onChange={(event) => setSelectedCosts((prev) => event.target.checked ? [...prev, item.id] : prev.filter((id) => id !== item.id))} />{item.description || (item.cost_type === 'labor' ? 'دستمزد' : 'سربار')} · {formatNumber(item.amount)}</label>)}
        <div className="grid gap-2 sm:grid-cols-[8rem_1fr_8rem_auto]">
          <select aria-label="نوع هزینه" className="rounded border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2" value={newCostType} onChange={(event) => setNewCostType(event.target.value as 'labor' | 'overhead')}><option value="labor">دستمزد</option><option value="overhead">سربار و سایر</option></select>
          <Input aria-label="شرح هزینه" placeholder="شرح هزینه، مثل برق یا بسته‌بندی" value={newCostDescription} onChange={(event) => setNewCostDescription(event.target.value)} />
          <Input aria-label="مبلغ هزینه" type="number" min="0" placeholder="مبلغ" value={newCostAmount} onChange={(event) => setNewCostAmount(event.target.value)} />
          <Button size="sm" variant="outline" onClick={addCostToReceipt} loading={pending}>افزودن هزینه</Button>
        </div>
        <Button size="sm" onClick={doBatchPost} loading={pending}>ثبت قطعی رسید، مصرف و اسناد</Button>
      </div>}
      {breakdown && <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--text-secondary)]">
        <span>مواد: {formatNumber(breakdown.material_cost)}</span><span>دستمزد: {formatNumber(breakdown.labor_cost)}</span><span>سربار و سایر: {formatNumber(breakdown.overhead_cost)}</span><span>ارزش بازیافت ضایعات: {formatNumber(breakdown.scrap_recovery_value)}</span><span>زیان معیوب: {formatNumber(breakdown.defect_loss)}</span><span>جمع هزینه: {formatNumber(breakdown.total_cost)}</span><span>ارزش موجودی سالم: {formatNumber(breakdown.inventory_value)}</span><span>ارزش موجودی معیوب: {formatNumber(breakdown.defective_inventory_value)}</span><span>زمان برآوردی: {formatNumber(breakdown.estimated_minutes)} دقیقه</span><span>زمان واقعی: {breakdown.actual_minutes === null ? 'ثبت‌نشده' : `${formatNumber(breakdown.actual_minutes)} دقیقه`}</span><span>فی سالم: {breakdown.unit_cost === null ? 'محاسبه‌نشده' : formatNumber(breakdown.unit_cost)}</span>
      </div>}
      {breakdown && breakdown.materials.length > 0 && <div className="mt-2 overflow-x-auto"><table className="w-full text-xs"><thead><tr><th className="text-start">ماده</th><th>پیشنهادی</th><th>واقعی</th><th>اختلاف</th><th>ارزش واقعی</th></tr></thead><tbody>{breakdown.materials.map(item => <tr key={item.variant_id}><td>{item.name}</td><td className="text-center">{formatNumber(item.suggested_quantity)} {item.unit}</td><td className="text-center">{formatNumber(item.actual_quantity)} {item.unit}</td><td className="text-center">{formatNumber(item.variance_quantity)}</td><td className="text-center">{formatNumber(item.actual_value)}</td></tr>)}</tbody></table></div>}
      {rowError && <Alert variant="danger" className="mt-2">{rowError}</Alert>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// اسناد «قدیمی» (پیش از قواعد مالکیت بها) که هیچ اثری در انبار نداشتند: ساخت سند انبار با همان تاریخ
function LegacyDocsNotice({ tenantId, orderId, count, onDone }: { tenantId: string; orderId: string; count: number; onDone: () => void }) {
  const { canAll } = usePermissions();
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
        {!result && canAll(['prd:issue:post', 'prd:order:correct']) && <Button size="sm" variant="outline" onClick={run} loading={pending}>ثبت اثر انباری سندهای قدیمی</Button>}
      </div>
      {error && <p className="mt-1 text-sm">{error}</p>}
    </Alert>
  );
}
