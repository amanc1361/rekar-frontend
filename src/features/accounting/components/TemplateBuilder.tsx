'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import {
  Alert, Button, FormField, Input,
} from '@/components/ui';
import { cn, toFa } from '@/lib/utils';
import { createTemplateAction } from '../actions';
import type { CreateTemplateInput } from '../api';

type LineRow = {
  rowKey: string;
  account_code: string;
  side: 'debit' | 'credit';
  amount_expr: string;
  description_expr: string;
};

type VarRow = {
  rowKey: string;
  key: string;
  label: string;
  type: 'number' | 'text' | 'date';
  required: boolean;
};

const newLine = (): LineRow => ({
  rowKey: Math.random().toString(36).slice(2),
  account_code: '', side: 'debit', amount_expr: '', description_expr: '',
});
const newVar = (): VarRow => ({
  rowKey: Math.random().toString(36).slice(2),
  key: '', label: '', type: 'number', required: true,
});

type Props = {
  tenantId: string;
};

/**
 * TemplateBuilder — ساخت قالب سند
 *
 * کاربر:
 *   1. اسم قالب
 *   2. متغیرها (مثل amount, month) — placeholder در amount_expr و description_expr
 *   3. ردیف‌های قالب با کد سرفصل + side + amount_expr (می‌تواند {amount} باشد)
 */
export function TemplateBuilder({ tenantId }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [variables, setVariables] = useState<VarRow[]>([
    { rowKey: 'v1', key: 'amount', label: 'مبلغ', type: 'number', required: true },
  ]);
  const [lines, setLines] = useState<LineRow[]>([newLine(), newLine()]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) { setError('نام قالب الزامی است'); return; }
    if (lines.length < 2) { setError('قالب حداقل ۲ ردیف باید داشته باشد'); return; }

    for (const [idx, line] of lines.entries()) {
      if (!line.account_code.trim()) {
        setError('ردیف ' + toFa(idx + 1) + ': کد سرفصل را وارد کنید');
        return;
      }
      if (!line.amount_expr.trim()) {
        setError('ردیف ' + toFa(idx + 1) + ': عبارت مبلغ را وارد کنید');
        return;
      }
    }

    const input: CreateTemplateInput = {
      name: name.trim(),
      description: description.trim() || undefined,
      template_data: lines.map((l) => ({
        account_code: l.account_code.trim(),
        side: l.side,
        amount_expr: l.amount_expr.trim(),
        description_expr: l.description_expr.trim(),
        dimension_defaults: [],
      })),
      variables: variables
        .filter((v) => v.key.trim())
        .map((v) => ({
          key: v.key.trim(),
          label: v.label.trim() || v.key.trim(),
          type: v.type,
          required: v.required,
          default: '',
        })),
    };

    startTransition(async () => {
      const result = await createTemplateAction(tenantId, input);
      if (result.ok) {
        router.push(`/tenants/${tenantId}/accounting/templates`);
      } else {
        setError(result.message ?? 'خطا در ذخیره');
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <Alert variant="danger">{error}</Alert>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="نام قالب" required htmlFor="t_name">
          <Input id="t_name" value={name} onChange={(e) => setName(e.target.value)} placeholder="پرداخت اجاره ماهانه" required />
        </FormField>
        <FormField label="توضیحات" htmlFor="t_desc" hint="اختیاری">
          <Input id="t_desc" value={description} onChange={(e) => setDescription(e.target.value)} />
        </FormField>
      </div>

      {/* Variables section */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-[var(--text-primary)]">متغیرهای قالب</h3>
          <p className="text-xs text-[var(--text-tertiary)]">
            با {'{key}'} در ردیف‌ها استفاده کنید
          </p>
        </div>
        <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-2 py-2 text-start">کلید (key)</th>
                <th className="px-2 py-2 text-start">برچسب</th>
                <th className="px-2 py-2 text-start w-28">نوع</th>
                <th className="px-2 py-2 text-start w-20">الزامی</th>
                <th className="px-2 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {variables.map((v, idx) => (
                <tr key={v.rowKey} className="border-b border-[var(--border-primary)] last:border-0">
                  <td className="px-2 py-2">
                    <Input dir="ltr" value={v.key} onChange={(e) => updateVar(idx, { key: e.target.value })} placeholder="amount" className="h-9" />
                  </td>
                  <td className="px-2 py-2">
                    <Input value={v.label} onChange={(e) => updateVar(idx, { label: e.target.value })} placeholder="مبلغ" className="h-9" />
                  </td>
                  <td className="px-2 py-2">
                    <select
                      value={v.type}
                      onChange={(e) => updateVar(idx, { type: e.target.value as 'number' | 'text' | 'date' })}
                      className={cn('h-9 w-full rounded-md border bg-[var(--bg-primary)] px-2 text-sm border-[var(--border-primary)]')}
                    >
                      <option value="number">عدد</option>
                      <option value="text">متن</option>
                      <option value="date">تاریخ</option>
                    </select>
                  </td>
                  <td className="px-2 py-2 text-center">
                    <input type="checkbox" checked={v.required} onChange={(e) => updateVar(idx, { required: e.target.checked })} className="w-4 h-4" />
                  </td>
                  <td className="px-2 py-2">
                    <button type="button" onClick={() => removeVar(idx)} className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)]">
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button type="button" variant="ghost" size="sm" iconStart={<Plus size={12} />} onClick={() => setVariables([...variables, newVar()])}>
          افزودن متغیر
        </Button>
      </div>

      {/* Lines section */}
      <div className="space-y-2">
        <h3 className="text-sm font-medium text-[var(--text-primary)]">ردیف‌های قالب</h3>
        <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-2 py-2 text-start w-32">کد سرفصل</th>
                <th className="px-2 py-2 text-start w-28">سمت</th>
                <th className="px-2 py-2 text-start">عبارت مبلغ</th>
                <th className="px-2 py-2 text-start">عبارت شرح</th>
                <th className="px-2 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, idx) => (
                <tr key={l.rowKey} className="border-b border-[var(--border-primary)] last:border-0">
                  <td className="px-2 py-2">
                    <Input dir="ltr" value={l.account_code} onChange={(e) => updateLine(idx, { account_code: e.target.value })} placeholder="1011" className="h-9" />
                  </td>
                  <td className="px-2 py-2">
                    <select
                      value={l.side}
                      onChange={(e) => updateLine(idx, { side: e.target.value as 'debit' | 'credit' })}
                      className={cn('h-9 w-full rounded-md border bg-[var(--bg-primary)] px-2 text-sm border-[var(--border-primary)]')}
                    >
                      <option value="debit">بدهکار</option>
                      <option value="credit">بستانکار</option>
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <Input dir="ltr" value={l.amount_expr} onChange={(e) => updateLine(idx, { amount_expr: e.target.value })} placeholder="{amount}" className="h-9" />
                  </td>
                  <td className="px-2 py-2">
                    <Input value={l.description_expr} onChange={(e) => updateLine(idx, { description_expr: e.target.value })} placeholder="مثلاً: اجاره {month}" className="h-9" />
                  </td>
                  <td className="px-2 py-2">
                    <button
                      type="button"
                      onClick={() => removeLine(idx)}
                      disabled={lines.length <= 2}
                      className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      <Trash2 size={13} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Button type="button" variant="ghost" size="sm" iconStart={<Plus size={12} />} onClick={() => setLines([...lines, newLine()])}>
          افزودن ردیف
        </Button>
      </div>

      <div className="flex justify-end gap-2 pt-4 border-t border-[var(--border-primary)]">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
          انصراف
        </Button>
        <Button type="submit" variant="primary" loading={pending}>
          ذخیره قالب
        </Button>
      </div>
    </form>
  );

  function updateVar(idx: number, patch: Partial<VarRow>) {
    setVariables((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  }
  function removeVar(idx: number) {
    setVariables((prev) => prev.filter((_, i) => i !== idx));
  }
  function updateLine(idx: number, patch: Partial<LineRow>) {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  }
  function removeLine(idx: number) {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((_, i) => i !== idx));
  }
}
