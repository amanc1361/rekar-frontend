'use client';
import { useCallback, useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Badge, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';
import { assignRoutingAction, listOperationsAction, listRoutingsAction, orderRoutingAction, recordOperationAction } from '../actions';
import type { ProductionOrder } from '../types';
import type { OperationInput, ProductionOperation, ProductionRouting } from '../types/routing';
import { formatNumber, toFa } from '@/lib/utils';

const statusNames = { pending: 'در انتظار', in_progress: 'در جریان', on_hold: 'متوقف', completed: 'تکمیل‌شده' };
export function OrderOperationsPanel({ tenantId, order }: { tenantId: string; order: ProductionOrder }) {
  const { can } = usePermissions();
  const router = useRouter();
  const [opened, setOpened] = useState(Boolean(order.routing_id));
  const [route, setRoute] = useState<ProductionRouting | null>(null);
  const [options, setOptions] = useState<ProductionRouting[]>([]);
  const [more, setMore] = useState(false);
  const [page, setPage] = useState(1);
  const [routingId, setRoutingId] = useState(order.routing_id || '');
  const [operations, setOperations] = useState<ProductionOperation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, transition] = useTransition();
  const [form, setForm] = useState<{ operation: ProductionOperation; input: OperationInput } | null>(null);
  const canOperate = can('prd:operation:record') && ['released', 'in_progress'].includes(order.status);
  const load = useCallback(async () => {
    if (!opened) return;
    const r = await orderRoutingAction(tenantId, order.id);
    if (r.status === 'success') setRoute(r.data.routing); else setError(r.message);
    if (can('prd:operation:read')) {
      const ops = await listOperationsAction(tenantId, order.id);
      if (ops.status === 'success') setOperations(ops.data); else setError(ops.message);
    }
  }, [tenantId, order.id, order.status, opened, can]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    if (!opened || order.status !== 'draft' || !can('prd:routing:read')) return;
    let active = true;
    listRoutingsAction(tenantId, order.product_id, page).then((r) => {
      if (!active) return;
      if (r.status === 'error') setError(r.message);
      else {
        setOptions((old) => page === 1 ? r.data.data : [...old.filter((v) => !r.data.data.some((n) => n.id === v.id)), ...r.data.data]);
        setMore(page * 50 < r.data.total);
      }
    });
    return () => { active = false; };
  }, [opened, order.status, order.product_id, tenantId, page, can]);
  function assign() {
    transition(async () => {
      const r = await assignRoutingAction(tenantId, order.id, routingId || null);
      if (r.status === 'error') setError(r.message); else { setError(null); await load(); router.refresh(); }
    });
  }
  function act(op: ProductionOperation, action: OperationInput['action']) {
    setError(null);
    const input: OperationInput = { request_key: crypto.randomUUID(), action };
    if (['report', 'complete', 'hold', 'correct'].includes(action)) {
      setForm({ operation: op, input }); return;
    }
    transition(async () => {
      const r = await recordOperationAction(tenantId, order.id, op.id, input);
      if (r.status === 'error') setError(r.message); else { await load(); router.refresh(); }
    });
  }
  function submit() {
    if (!form) return;
    if (['hold', 'correct'].includes(form.input.action) && !form.input.reason?.trim()) { setError('علت توقف یا بازگشایی عملیات را وارد کنید'); return; }
    transition(async () => {
      const r = await recordOperationAction(tenantId, order.id, form.operation.id, form.input);
      if (r.status === 'error') setError(r.message);
      else { setError(null); setForm(null); await load(); router.refresh(); }
    });
  }
  if (!can('prd:operation:read') && !can('prd:routing:read')) return null;
  return <Card><CardContent className="p-4 space-y-3">
    <div className="flex justify-between gap-3 items-center"><h2 className="font-semibold">تولید مرحله‌ای {order.routing_id ? '' : '(اختیاری)'}</h2><Button size="sm" variant="ghost" onClick={() => setOpened((v) => !v)}>{opened ? 'بستن جزئیات' : 'مسیر و عملیات'}</Button></div>
    {!opened && <p className="text-xs text-[var(--text-tertiary)]">تولید ساده به مسیر، مرکز کاری یا ماشین نیاز ندارد.</p>}
    {opened && <>
      {error && <Alert variant="danger">{error}</Alert>}
      {order.status === 'draft' && can('prd:order:update') && can('prd:routing:read') && <div className="space-y-2">
        <FormField label="نسخه مسیر تولید"><select className="w-full h-10 border border-[var(--border-primary)] bg-[var(--bg-primary)] rounded-md px-2 text-sm" value={routingId} onChange={(e) => setRoutingId(e.target.value)}><option value="">بدون مسیر — تولید ساده</option>{route && !options.some((o) => o.id === route.id) && <option value={route.id}>{route.name} · نسخه {toFa(route.version)}</option>}{options.filter((o) => o.is_active && o.published_at).map((o) => <option key={o.id} value={o.id}>{o.name} · نسخه {toFa(o.version)}</option>)}</select></FormField>
        <div className="flex gap-2"><Button size="sm" loading={pending} onClick={assign}>ثبت انتخاب مسیر</Button>{more && <Button size="sm" variant="ghost" onClick={() => setPage((p) => p + 1)}>بارگذاری مسیرهای بیشتر</Button>}</div>
      </div>}
      {route && <p className="text-sm text-[var(--text-tertiary)]">{route.name} · نسخه {toFa(route.version)} {order.routing_frozen ? '· تثبیت‌شده در دستور' : '· پس از تأیید تثبیت می‌شود'}</p>}
      {operations.length === 0 && <p className="text-sm text-[var(--text-tertiary)]">{route ? 'عملیات هنگام آزادسازی از همین نسخه ساخته می‌شوند.' : 'این دستور تولید ساده است.'}</p>}
      <div className="space-y-3">{operations.map((op) => <div key={op.id} className="rounded-lg border border-[var(--border-secondary)] p-3 space-y-3">
        <div className="flex flex-wrap justify-between gap-2"><h3 className="text-sm font-semibold">{toFa(op.sequence)}. {op.step.name}</h3><Badge variant={op.status === 'completed' ? 'success' : op.status === 'on_hold' ? 'warning' : 'default'}>{statusNames[op.status]}</Badge></div>
        {(op.step.work_center_name || op.step.resource_name) && <p className="text-xs text-[var(--text-tertiary)]">{[op.step.work_center_name, op.step.resource_name].filter(Boolean).join(' · ')}</p>}
        {op.step.depends_on.length > 0 && <p className="text-xs text-[var(--text-tertiary)]">پیش‌نیاز: {op.step.depends_on.map((key) => operations.find((v) => v.step.key === key)?.step.name || key).join('، ')}</p>}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs"><span>سالم: {formatNumber(op.good_quantity)}</span><span>معیوب: {formatNumber(op.defective_quantity)}</span><span>ضایعات: {formatNumber(op.scrap_quantity)}</span><span>کار: {formatNumber(op.labor_minutes)} دقیقه</span><span>ماشین: {formatNumber(op.machine_minutes)} دقیقه</span></div>
        {canOperate && <div className="flex flex-wrap gap-2">
          {op.status === 'pending' && <Button size="sm" disabled={op.step.depends_on.some((key) => operations.find((v) => v.step.key === key)?.status !== 'completed')} loading={pending} onClick={() => act(op, 'start')}>شروع مرحله</Button>}
          {op.status === 'in_progress' && <><Button size="sm" variant="outline" loading={pending} onClick={() => act(op, 'report')}>ثبت مقدار و زمان</Button><Button size="sm" variant="outline" onClick={() => act(op, 'complete')}>تکمیل مرحله</Button><Button size="sm" variant="ghost" onClick={() => act(op, 'hold')}>توقف مرحله</Button></>}
          {op.status === 'on_hold' && <Button size="sm" loading={pending} onClick={() => act(op, 'resume')}>ادامه مرحله</Button>}
          {op.status === 'completed' && can('prd:order:correct') && <Button size="sm" variant="ghost" onClick={() => act(op, 'correct')}>بازگشایی مرحله</Button>}
        </div>}
      </div>)}</div>
      {form && <div className="rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-4 space-y-3">
        <h3 className="text-sm font-semibold">{form.operation.step.name} — {form.input.action === 'hold' ? 'توقف' : form.input.action === 'correct' ? 'بازگشایی' : form.input.action === 'complete' ? 'تکمیل مرحله' : 'گزارش عملیات'}</h3>
        {['report', 'complete'].includes(form.input.action) && <><p className="text-xs text-[var(--text-tertiary)]">فقط مقدار و زمان جدید این گزارش را وارد کنید. گزارش عملیات به‌تنهایی رسید انبار یا هزینه دستمزد ایجاد نمی‌کند.</p><div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{([
          ['good_quantity', 'سالم جدید'], ['defective_quantity', 'معیوب جدید'], ['scrap_quantity', 'ضایعات جدید'], ['labor_minutes', 'دقیقه کار جدید'], ['machine_minutes', 'دقیقه ماشین جدید'],
        ] as const).map(([key, label]) => <FormField key={key} label={label}><Input aria-label={label} type="number" min="0" step="0.0001" value={form.input[key] || ''} onChange={(e) => setForm({ ...form, input: { ...form.input, [key]: e.target.value || undefined } })} /></FormField>)}</div></>}
        <FormField label="علت یا توضیح"><Input aria-label="علت عملیات" value={form.input.reason || ''} onChange={(e) => setForm({ ...form, input: { ...form.input, reason: e.target.value } })} /></FormField>
        <div className="flex gap-2"><Button size="sm" loading={pending} onClick={submit}>ثبت عملیات</Button><Button size="sm" variant="ghost" onClick={() => setForm(null)}>انصراف</Button></div>
      </div>}
    </>}
  </CardContent></Card>;
}
