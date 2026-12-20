'use client';
import { AccountingCostSourcePicker } from './AccountingCostSourcePicker';

import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';
import type { ProductionOperation } from '../types/routing';
import { listOperationsAction } from '../actions';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { useState, useEffect, useTransition, useCallback } from 'react';
import { Card, CardContent, Button, Badge, Alert, Input } from '@/components/ui';
import { Plus, Trash2, Wand2, Layers } from 'lucide-react';
import {
  listProductionCostsAction, addProductionCostAction,
  deleteProductionCostAction, applyDefaultRatesAction,
} from '@/features/manufacturing/actions';
import { formatNumber, toFa } from '@/lib/utils';
import type { ProductionOrder, ProductionOrderCost, ProdCostType } from '@/features/manufacturing/types';

const COST_TYPE_LABEL: Record<ProdCostType, string> = {
  overhead: 'سربار',
  labor: 'دستمزد',
};

type Props = { tenantId: string; order: ProductionOrder };

export function OrderCostingPanel({ tenantId, order }: Props) {
  const { can } = usePermissions();
  const [costs, setCosts] = useState<ProductionOrderCost[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [costType, setCostType] = useState<ProdCostType>('overhead');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [basis, setBasis] = useState<'amount' | 'hours' | 'units'>('amount');
  const [basisQuantity, setBasisQuantity] = useState('');
  const [unitRate, setUnitRate] = useState('');
  const [workLabel, setWorkLabel] = useState('');
  const [costDate, setCostDate] = useState(new Date().toISOString().slice(0, 10));
  const [existingSource, setExistingSource] = useState(false);
  const [sourceLine, setSourceLine] = useState('');
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());
  const [operationId, setOperationId] = useState('');
  const [operations, setOperations] = useState<ProductionOperation[]>([]);
  useEffect(() => { if (can('prd:operation:read')) listOperationsAction(tenantId, order.id).then((r) => { if (r.status === 'success') setOperations(r.data); }); }, [tenantId, order.id, order.status, can]);

  const editable = can('prd:cost:create') && order.cost_status !== 'final' && !['closed', 'cancelled'].includes(order.status);

  const reload = useCallback(() => {
    startTransition(async () => {
      const r = await listProductionCostsAction(tenantId, order.id);
      if (r.status === 'success') setCosts(r.data);
    });
  }, [tenantId, order.id]);

  useEffect(() => { reload(); }, [reload]);

  function add() {
    if (existingSource && !sourceLine) { setError('ردیف معتبر منبع حسابداری را انتخاب کنید'); return; }
    if (basis === 'amount' && (!amount.trim() || Number(amount) <= 0)) { setError('مبلغ باید بزرگ‌تر از صفر باشد'); return; }
    if (basis !== 'amount' && (!(Number(basisQuantity) > 0) || !(Number(unitRate) > 0))) { setError('ساعت/تعداد و فی مثبت را وارد کنید'); return; }
    setError(null);
    startTransition(async () => {
      const r = await addProductionCostAction(tenantId, order.id, {
        cost_date: costDate, source_journal_line_id: existingSource ? sourceLine : undefined, calculation_basis: basis, basis_quantity: basis === 'amount' ? '0' : basisQuantity.trim(), unit_rate: basis === 'amount' ? '0' : unitRate.trim(), work_label: workLabel.trim(), request_key: requestKey, operation_id: operationId || undefined, cost_type: costType, description: description.trim(), amount: basis === 'amount' ? amount.trim() : '0',
      });
      if (r.status === 'error') setError(r.message);
      else { setShowForm(false); setDescription(''); setAmount(''); setBasisQuantity(''); setUnitRate(''); setWorkLabel(''); setSourceLine(''); setExistingSource(false); setRequestKey(crypto.randomUUID()); reload(); }
    });
  }

  function remove(id: string) {
    startTransition(async () => {
      const r = await deleteProductionCostAction(tenantId, id);
      if (r.status === 'error') setError(r.message);
      else reload();
    });
  }

  function applyDefaults() {
    setError(null);
    startTransition(async () => {
      const r = await applyDefaultRatesAction(tenantId, order.id);
      if (r.status === 'error') setError(r.message);
      else reload();
    });
  }

  const totalOverhead = costs.filter((c) => c.cost_type === 'overhead').reduce((s, c) => s + Number(c.amount), 0);
  const totalLabor = costs.filter((c) => c.cost_type === 'labor').reduce((s, c) => s + Number(c.amount), 0);
  const materialCost = Number(order.total_material_cost || 0);
  const grandTotal = materialCost + totalOverhead + totalLabor;

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold flex items-center gap-2"><Layers size={16} /> بهای تمام‌شده</h2>
          {editable && (
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={applyDefaults} loading={pending} iconStart={<Wand2 size={14} />}>
                اعمال نرخ پیش‌فرض
              </Button>
              {!showForm && (
                <Button variant="outline" size="sm" onClick={() => { setRequestKey(crypto.randomUUID()); setShowForm(true); }} iconStart={<Plus size={14} />}>
                  افزودن هزینه
                </Button>
              )}
            </div>
          )}
        </div>

        {error && <Alert variant="danger" className="mb-3">{error}</Alert>}

        {/* تفکیک بهای تمام‌شده */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <CostBox label="مواد مستقیم" value={materialCost} />
          <CostBox label="سربار" value={totalOverhead} accent="warning" />
          <CostBox label="دستمزد" value={totalLabor} accent="info" />
          <CostBox label="جمع کل" value={grandTotal} accent="brand" bold />
        </div>

        {order.status === 'completed' && Number(order.unit_cost) > 0 && (
          <div className="mb-4 p-3 rounded-lg bg-[var(--bg-secondary)] flex items-center justify-between">
            <span className="text-sm text-[var(--text-muted)]">بهای تمام‌شده‌ی هر واحد محصول</span>
            <span className="text-lg font-bold tabular-nums">{formatNumber(order.unit_cost)} ریال</span>
          </div>
        )}

        {showForm && operations.length > 0 && <div className="mb-3"><label className="text-xs mb-1 block">انتساب هزینه</label><select aria-label="انتساب هزینه" value={operationId} onChange={(e) => setOperationId(e.target.value)} className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"><option value="">کل دستور</option>{operations.map((op) => <option key={op.id} value={op.id}>{op.step.name}</option>)}</select></div>}
        {showForm && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4 p-3 rounded-lg bg-[var(--bg-secondary)]">
            <div>
              <label className="text-xs mb-1 block text-[var(--text-muted)]">نوع</label>
              <select value={costType} onChange={(e) => setCostType(e.target.value as ProdCostType)}
                className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm">
                <option value="overhead">سربار</option>
                <option value="labor">دستمزد</option>
              </select>
            </div>
            <div>
              <label className="text-xs mb-1 block text-[var(--text-muted)]">شرح</label>
              <input value={description} onChange={(e) => setDescription(e.target.value)}
                placeholder="مثلاً برق و استهلاک"
                className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm" />
            </div>
            <div><label className="text-xs mb-1 block">مبنای محاسبه</label><select aria-label="مبنای هزینه" value={basis} onChange={e => setBasis(e.target.value as 'amount' | 'hours' | 'units')} className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"><option value="amount">مبلغ مستقیم</option><option value="hours">ساعت کار</option><option value="units">تعداد تولید</option></select></div>
            <div><label className="text-xs mb-1 block">نیروی اجرایی یا گروه (اختیاری)</label><input aria-label="نیروی اجرایی یا گروه" value={workLabel} onChange={e => setWorkLabel(e.target.value)} className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm" /></div>
            {basis !== 'amount' && <><div><label className="text-xs mb-1 block">{basis === 'hours' ? 'ساعت کار' : 'تعداد'}</label><input aria-label="مقدار مبنای هزینه" type="number" min="0" step="0.0001" value={basisQuantity} onChange={e => setBasisQuantity(e.target.value)} className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm" /></div><div><label className="text-xs mb-1 block">فی هر {basis === 'hours' ? 'ساعت' : 'واحد'} (ریال)</label><input aria-label="فی مبنای هزینه" type="number" min="0" step="0.0001" value={unitRate} onChange={e => setUnitRate(e.target.value)} className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm" /></div><p className="md:col-span-3 text-xs text-[var(--text-tertiary)]">مبلغ در سرور با حاصل ساعت/تعداد ضرب‌در فی و دقت مالی سامانه محاسبه می‌شود. این مشخصات صرفاً کارکرد تولید است.</p></>}
            {basis === 'amount' && <div>
              <label className="text-xs mb-1 block text-[var(--text-muted)]">مبلغ (ریال)</label>
              <MoneyInput value={amount} onChange={(value) => setAmount(value)}
                className="w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm" />
            </div>}
            <div><label className="text-xs mb-1 block">تاریخ هزینه</label><Input aria-label="تاریخ هزینه" type="date" value={costDate} onChange={e => setCostDate(e.target.value)} className="w-full rounded border p-2" /></div>
            {can('acc:journal:read') && <div className="md:col-span-3 space-y-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={existingSource} onChange={e => setExistingSource(e.target.checked)} />تخصیص هزینه قبلاً ثبت‌شده در حسابداری</label>{existingSource && <AccountingCostSourcePicker tenantId={tenantId} value={sourceLine} onChange={setSourceLine} />}</div>}
            <div className="md:col-span-3 flex gap-2">
              <Button variant="primary" size="sm" onClick={add} loading={pending}>ثبت</Button>
              <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>انصراف</Button>
            </div>
          </div>
        )}

        {costs.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] text-center py-3">
            هنوز هزینه‌ی سربار/دستمزدی ثبت نشده است
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="px-2 py-1 text-start">نوع</th>
                  <th className="px-2 py-1 text-start">شرح</th>
                  <th className="px-2 py-1 text-end">مبلغ</th>
                  {editable && <th className="px-2 py-1"></th>}
                </tr>
              </thead>
              <tbody>
                {costs.map((c) => (
                  <tr key={c.id} className="border-t border-[var(--border-primary)]">
                    <td className="px-2 py-1.5">
                      <Badge variant={c.cost_type === 'overhead' ? 'warning' : 'info'} size="sm">
                        {COST_TYPE_LABEL[c.cost_type]}
                      </Badge>
                    </td>
                    <td className="px-2 py-1.5 text-[var(--text-secondary)]">{c.description || '—'}{c.work_label && <div className="text-xs text-[var(--text-tertiary)]">{c.work_label}</div>}{c.calculation_basis && c.calculation_basis !== 'amount' && <div className="text-xs text-[var(--text-tertiary)]">{formatNumber(c.basis_quantity || '0')} {c.calculation_basis === 'hours' ? 'ساعت' : 'واحد'} × فی {formatNumber(c.unit_rate || '0')}</div>}</td>
                    <td className="px-2 py-1.5 text-end tabular-nums">{formatNumber(c.amount)}</td>
                    {editable && (
                      <td className="px-2 py-1.5 text-end">
                        <button disabled={!can('prd:cost:delete')} onClick={() => remove(c.id)} className="text-[var(--danger)] hover:opacity-70">
                          <Trash2 size={14} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CostBox({ label, value, accent, bold }: { label: string; value: number; accent?: 'warning' | 'info' | 'brand'; bold?: boolean }) {
  const color = accent === 'warning' ? 'text-[var(--warning)]'
    : accent === 'info' ? 'text-[var(--info,#3b82f6)]'
    : accent === 'brand' ? 'text-[var(--brand,#6366f1)]'
    : 'text-[var(--text-primary)]';
  return (
    <div className="p-3 rounded-lg bg-[var(--bg-secondary)]">
      <p className="text-xs text-[var(--text-muted)] mb-1">{label}</p>
      <p className={`tabular-nums ${bold ? 'text-base font-bold' : 'text-sm font-medium'} ${color}`}>
        {formatNumber(value)}
      </p>
    </div>
  );
}
