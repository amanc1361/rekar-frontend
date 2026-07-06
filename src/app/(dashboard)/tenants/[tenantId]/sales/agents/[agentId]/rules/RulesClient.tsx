'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Plus, Trash2, X, Save, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { upsertRuleAction, deleteRuleAction } from '@/features/agents/actions';
import {
  RULE_SCOPE_LABELS, COMMISSION_TYPE_LABELS, COMMISSION_BASE_LABELS,
  AGENT_TYPE_LABELS, AGENT_TYPE_BADGES,
} from '@/features/agents/helpers';
import { formatNumber, toFa, cn } from '@/lib/utils';
import type {
  CommissionRule, SalesAgent, RuleScope, CommissionType, CommissionBase,
} from '@/types/api';

type Props = {
  tenantId: string;
  agent: SalesAgent;
  initialRules: CommissionRule[];
};

export function RulesClient({ tenantId, agent, initialRules }: Props) {
  const [rules, setRules] = useState(initialRules);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [scope, setScope] = useState<RuleScope>('all');
  const [scopeId, setScopeId] = useState('');
  const [ctype, setCtype] = useState<CommissionType>('percentage');
  const [rate, setRate] = useState('');
  const [fixedAmount, setFixedAmount] = useState('');
  const [base, setBase] = useState<CommissionBase>('net');
  const [priority, setPriority] = useState('0');
  const [isActive, setIsActive] = useState(true);
  const [notes, setNotes] = useState('');

  const resetForm = () => {
    setScope('all'); setScopeId(''); setCtype('percentage');
    setRate(''); setFixedAmount(''); setBase('net');
    setPriority('0'); setIsActive(true); setNotes('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (scope !== 'all' && !scopeId.trim()) {
      setError('برای این scope، شناسه (scope_id) الزامی است (UUID محصول/دسته/مشتری)');
      return;
    }
    if (ctype === 'percentage' && !rate) { setError('درصد را وارد کنید'); return; }
    if (ctype === 'fixed' && !fixedAmount) { setError('مبلغ ثابت را وارد کنید'); return; }
    if (ctype === 'mixed' && (!rate || !fixedAmount)) {
      setError('برای ترکیبی، هم درصد و هم مبلغ ثابت لازم است'); return;
    }

    startTransition(async () => {
      const r = await upsertRuleAction(tenantId, agent.id, {
        scope,
        scope_id: scope === 'all' ? null : scopeId.trim(),
        commission_type: ctype,
        rate: rate || null,
        fixed_amount: fixedAmount || null,
        base,
        priority: parseInt(priority, 10) || 0,
        is_active: isActive,
        notes: notes.trim(),
      });
      if (r.status === 'success') {
        setRules((cur) => {
          const idx = cur.findIndex((x) =>
            x.scope === r.data.scope && x.scope_id === r.data.scope_id);
          if (idx >= 0) {
            const copy = [...cur]; copy[idx] = r.data; return copy;
          }
          return [r.data, ...cur];
        });
        setShowForm(false);
        resetForm();
      } else { setError(r.message); }
    });
  };

  const handleDelete = async (r: CommissionRule) => {
    if (!await confirmAction('حذف این قاعده کمیسیون؟')) return;
    startTransition(async () => {
      const res = await deleteRuleAction(tenantId, r.id);
      if (res.status === 'success') {
        setRules((cur) => cur.filter((x) => x.id !== r.id));
      } else { setError(res.message); }
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href={`/tenants/${tenantId}/sales/agents/list`}
              className="text-sm text-[var(--text-tertiary)] hover:text-[var(--text-primary)] flex items-center gap-1"
            >
              <ArrowRight size={12} />
              فهرست ویزیتورها
            </Link>
          </div>
          <h1 className="text-xl font-bold">
            قواعد کمیسیون
          </h1>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm text-[var(--text-secondary)]">{agent.full_name}</span>
            <Badge variant={AGENT_TYPE_BADGES[agent.agent_type]} size="sm">
              {AGENT_TYPE_LABELS[agent.agent_type]}
            </Badge>
            <span className="text-xs tabular-nums text-[var(--text-tertiary)]" dir="ltr">{agent.code}</span>
          </div>
        </div>
        <Button variant="primary" iconStart={<Plus size={14} />} onClick={() => setShowForm(true)}>
          قاعده جدید
        </Button>
      </div>

      {/* خلاصه ویزیتور پیش‌فرض */}
      <Card className="bg-[var(--bg-secondary)]/30">
        <CardContent className="p-3 text-xs space-y-1">
          <p className="font-semibold text-[var(--text-secondary)]">پیش‌فرض ویزیتور:</p>
          {agent.default_commission_type ? (
            <p>
              {COMMISSION_TYPE_LABELS[agent.default_commission_type] ?? '—'}
              {agent.default_commission_rate && <> — {toFa(agent.default_commission_rate)}%</>}
              {agent.default_fixed_per_invoice && <> — {formatNumber(agent.default_fixed_per_invoice)} ریال ثابت</>}
              {' / '} پایه: {COMMISSION_BASE_LABELS[agent.default_commission_base]}
            </p>
          ) : (
            <p className="text-[var(--text-tertiary)]">پیش‌فرضی تنظیم نشده است.</p>
          )}
          <p className="text-[var(--text-tertiary)]">
            قواعد زیر روی این پیش‌فرض غلبه می‌کنند (بر اساس priority و scope).
          </p>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      {showForm && (
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold">قاعده کمیسیون</h3>
              <button onClick={() => setShowForm(false)} className="text-[var(--text-tertiary)]">
                <X size={14} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <FormField label="scope (دامنه اعمال)" required>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {(['all', 'product', 'category', 'customer'] as RuleScope[]).map((s) => (
                    <label
                      key={s}
                      className={cn(
                        'relative flex items-center gap-2 rounded-md border-2 p-2 pe-9 cursor-pointer text-sm transition-all',
                        'focus-within:ring-2 focus-within:ring-[var(--color-brand-500)]/20',
                        scope === s
                          ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold shadow-sm'
                          : 'border-[var(--border-primary)] bg-[var(--bg-elevated)] hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
                      )}
                    >
                      <input
                        type="radio"
                        checked={scope === s}
                        onChange={() => setScope(s)}
                        className="accent-[var(--color-brand-500)]"
                      />
                      {scope === s && (
                        <CheckCircle2 size={16} className="absolute end-2.5 top-1/2 -translate-y-1/2 text-[var(--color-brand-500)]" aria-hidden="true" />
                      )}
                      {RULE_SCOPE_LABELS[s]}
                    </label>
                  ))}
                </div>
              </FormField>

              {scope !== 'all' && (
                <FormField label="UUID آیتم" required>
                  <Input
                    value={scopeId}
                    onChange={(e) => setScopeId(e.target.value)}
                    placeholder="UUID محصول/دسته/مشتری"
                    dir="ltr"
                    className="font-mono text-xs"
                  />
                  <p className="mt-1 text-xs text-[var(--text-tertiary)]">
                    شناسه آیتم را از صفحه مربوطه کپی کنید. (در آینده picker اضافه خواهد شد.)
                  </p>
                </FormField>
              )}

              <FormField label="روش محاسبه" required>
                <select
                  value={ctype}
                  onChange={(e) => setCtype(e.target.value as CommissionType)}
                  className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
                >
                  <option value="percentage">{COMMISSION_TYPE_LABELS.percentage}</option>
                  <option value="fixed">{COMMISSION_TYPE_LABELS.fixed}</option>
                  <option value="mixed">{COMMISSION_TYPE_LABELS.mixed}</option>
                </select>
              </FormField>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(ctype === 'percentage' || ctype === 'mixed') && (
                  <FormField label="درصد (0-100)">
                    <Input
                      type="number"
                      min={0}
                      max={100}
                      step="0.01"
                      value={rate}
                      onChange={(e) => setRate(e.target.value)}
                      dir="ltr"
                    />
                  </FormField>
                )}
                {(ctype === 'fixed' || ctype === 'mixed') && (
                  <FormField label="مبلغ ثابت (ریال)">
                    <MoneyInput value={fixedAmount} onChange={setFixedAmount} placeholder="0" />
                  </FormField>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <FormField label="پایه محاسبه">
                  <select
                    value={base}
                    onChange={(e) => setBase(e.target.value as CommissionBase)}
                    className="h-11 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm"
                  >
                    {(['gross', 'net', 'collected'] as CommissionBase[]).map((b) => (
                      <option key={b} value={b}>{COMMISSION_BASE_LABELS[b]}</option>
                    ))}
                  </select>
                </FormField>
                <FormField label="اولویت">
                  <Input
                    type="number"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                    placeholder="0"
                    dir="ltr"
                  />
                  <p className="mt-1 text-xs text-[var(--text-tertiary)]">عدد بزرگ‌تر = اولویت بالاتر</p>
                </FormField>
              </div>

              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                فعال
              </label>

              <FormField label="توضیحات">
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  className="w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 py-2 text-sm"
                />
              </FormField>

              <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border-primary)]">
                <Button type="button" variant="ghost" onClick={() => setShowForm(false)} disabled={pending}>
                  انصراف
                </Button>
                <Button type="submit" variant="primary" iconStart={<Save size={14} />} loading={pending}>
                  ذخیره قاعده
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {rules.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
              قاعده‌ای تعریف نشده — برای این ویزیتور از تنظیمات پیش‌فرض استفاده می‌شود.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="p-3 text-start">scope</th>
                  <th className="p-3 text-start">روش</th>
                  <th className="p-3 text-start">مقدار</th>
                  <th className="p-3 text-start">پایه</th>
                  <th className="p-3 text-end">اولویت</th>
                  <th className="p-3 text-start">وضعیت</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {rules.map((r) => (
                  <tr key={r.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
                    <td className="p-3 text-sm">
                      <div className="font-medium">{RULE_SCOPE_LABELS[r.scope]}</div>
                      {r.scope_id && (
                        <div className="text-xs text-[var(--text-tertiary)] tabular-nums font-mono mt-0.5" dir="ltr">
                          {r.scope_id.slice(0, 8)}...
                        </div>
                      )}
                    </td>
                    <td className="p-3 text-xs">{COMMISSION_TYPE_LABELS[r.commission_type ?? ''] ?? '—'}</td>
                    <td className="p-3 text-xs tabular-nums">
                      {r.rate && <div>{toFa(r.rate)}%</div>}
                      {r.fixed_amount && <div>{formatNumber(r.fixed_amount)}</div>}
                    </td>
                    <td className="p-3 text-xs">{COMMISSION_BASE_LABELS[r.base]}</td>
                    <td className="p-3 text-end text-xs tabular-nums">{toFa(r.priority)}</td>
                    <td className="p-3">
                      <Badge variant={r.is_active ? 'success' : 'default'} size="sm">
                        {r.is_active ? 'فعال' : 'غیرفعال'}
                      </Badge>
                    </td>
                    <td className="p-3 text-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        iconStart={<Trash2 size={11} />}
                        onClick={() => handleDelete(r)}
                        disabled={pending}
                      >
                        حذف
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
