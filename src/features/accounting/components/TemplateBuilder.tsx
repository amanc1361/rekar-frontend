'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import {
  Alert, Button, FormField, Input,
} from '@/components/ui';
import { cn, toFa } from '@/lib/utils';
import { AccountPicker } from './AccountPicker';
import { createTemplateAction, updateTemplateAction } from '../actions';
import type { CreateTemplateInput } from '../api';
import type { EntryTemplate, LedgerAccount } from '@/types/api';

type LineRow = {
  rowKey: string;
  account: LedgerAccount | null;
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

let rowSeq = 0;
const nextKey = () => `r${rowSeq++}`;

const newLine = (): LineRow => ({
  rowKey: nextKey(),
  account: null, side: 'debit', amount_expr: '', description_expr: '',
});
const newVar = (): VarRow => ({
  rowKey: nextKey(),
  key: '', label: '', type: 'number', required: true,
});

// همه‌ی توکن‌های {...} داخل یک عبارت
function extractTokens(expr: string): string[] {
  const out: string[] = [];
  const re = /\{([^}]+)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(expr)) !== null) {
    out.push(m[1].trim());
  }
  return out;
}

type Props = {
  tenantId: string;
  initialTemplate?: EntryTemplate;
  initialAccounts?: Record<string, LedgerAccount>;
};

/**
 * TemplateBuilder — ساخت و ویرایش قالب سند
 *
 * کاربر:
 *   1. اسم قالب
 *   2. متغیرها (مثل «مبلغ»، «ماه») — داخل آکولاد در عبارت‌ها استفاده می‌شوند
 *   3. ردیف‌های قالب: انتخاب سرفصل + بدهکار/بستانکار + عبارت مبلغ + عبارت شرح
 */
export function TemplateBuilder({ tenantId, initialTemplate, initialAccounts }: Props) {
  const router = useRouter();
  const isEdit = !!initialTemplate;
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(initialTemplate?.name ?? '');
  const [description, setDescription] = useState(initialTemplate?.description ?? '');
  const [variables, setVariables] = useState<VarRow[]>(() => {
    if (initialTemplate && initialTemplate.variables.length > 0) {
      return initialTemplate.variables.map((v) => ({
        rowKey: nextKey(),
        key: v.key, label: v.label, type: v.type, required: v.required,
      }));
    }
    return [{ rowKey: nextKey(), key: '', label: '', type: 'number', required: true }];
  });
  const [lines, setLines] = useState<LineRow[]>(() => {
    if (initialTemplate && initialTemplate.template_data.length > 0) {
      return initialTemplate.template_data.map((l) => ({
        rowKey: nextKey(),
        account: initialAccounts?.[l.account_code] ?? null,
        side: l.side,
        amount_expr: l.amount_expr,
        description_expr: l.description_expr ?? '',
      }));
    }
    return [newLine(), newLine()];
  });

  const definedKeys = variables.map((v) => v.key.trim()).filter(Boolean);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) { setError('نام قالب الزامی است'); return; }
    if (lines.length < 2) { setError('قالب حداقل ۲ ردیف باید داشته باشد'); return; }

    const knownKeys = new Set(definedKeys);

    for (const [idx, line] of lines.entries()) {
      const n = toFa(idx + 1);
      if (!line.account) {
        setError('ردیف ' + n + ': سرفصل را انتخاب کنید');
        return;
      }
      if (!line.amount_expr.trim()) {
        setError('ردیف ' + n + ': عبارت مبلغ را وارد کنید');
        return;
      }
      // هر توکن استفاده‌شده باید یک متغیر تعریف‌شده باشد
      for (const tok of [...extractTokens(line.amount_expr), ...extractTokens(line.description_expr)]) {
        if (!knownKeys.has(tok)) {
          setError('ردیف ' + n + ': متغیر «' + tok + '» تعریف نشده است — آن را در بخش متغیرها اضافه کنید');
          return;
        }
      }
    }

    const input: CreateTemplateInput = {
      name: name.trim(),
      description: description.trim() || undefined,
      template_data: lines.map((l) => ({
        account_code: l.account!.code,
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
      const result = isEdit
        ? await updateTemplateAction(tenantId, initialTemplate!.id, input)
        : await createTemplateAction(tenantId, input);
      if (result.ok) {
        router.push(`/tenants/${tenantId}/accounting/templates`);
        router.refresh();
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
        <FormField label="توضیحات" htmlFor="t_desc">
          <Input id="t_desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="اختیاری" />
        </FormField>
      </div>

      {/* Variables section */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-[var(--text-primary)]">متغیرهای قالب</h3>
          <p className="text-xs text-[var(--text-tertiary)]">
            متغیر را داخل آکولاد در عبارت‌ها استفاده کنید — مثلاً {'{مبلغ}'}
          </p>
        </div>
        <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-2 py-2 text-start">نام متغیر</th>
                <th className="px-2 py-2 text-start">برچسب نمایشی</th>
                <th className="px-2 py-2 text-start w-28">نوع</th>
                <th className="px-2 py-2 text-start w-20">الزامی</th>
                <th className="px-2 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {variables.map((v, idx) => (
                <tr key={v.rowKey} className="border-b border-[var(--border-primary)] last:border-0">
                  <td className="px-2 py-2">
                    <Input value={v.key} onChange={(e) => updateVar(idx, { key: e.target.value })} placeholder="مبلغ" className="h-9" />
                  </td>
                  <td className="px-2 py-2">
                    <Input value={v.label} onChange={(e) => updateVar(idx, { label: e.target.value })} placeholder="مبلغ اجاره" className="h-9" />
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
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-[var(--text-primary)]">ردیف‌های قالب</h3>
          {definedKeys.length > 0 && (
            <div className="flex flex-wrap items-center gap-1 text-xs text-[var(--text-tertiary)]">
              <span>متغیرهای موجود:</span>
              {definedKeys.map((k) => (
                <code key={k} className="rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 text-[var(--text-secondary)]">{`{${k}}`}</code>
              ))}
            </div>
          )}
        </div>
        <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
          <table className="w-full text-sm" style={{ minWidth: 720 }}>
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-2 py-2 text-start" style={{ width: 280 }}>سرفصل</th>
                <th className="px-2 py-2 text-start w-28">سمت</th>
                <th className="px-2 py-2 text-start">عبارت مبلغ</th>
                <th className="px-2 py-2 text-start">عبارت شرح</th>
                <th className="px-2 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, idx) => (
                <tr key={l.rowKey} className="border-b border-[var(--border-primary)] last:border-0 align-top">
                  <td className="px-2 py-2">
                    <AccountPicker
                      tenantId={tenantId}
                      value={l.account}
                      onChange={(acc) => updateLine(idx, { account: acc })}
                      postableOnly
                    />
                  </td>
                  <td className="px-2 py-2">
                    <select
                      value={l.side}
                      onChange={(e) => updateLine(idx, { side: e.target.value as 'debit' | 'credit' })}
                      className={cn('h-10 w-full rounded-md border bg-[var(--bg-primary)] px-2 text-sm border-[var(--border-primary)]')}
                    >
                      <option value="debit">بدهکار</option>
                      <option value="credit">بستانکار</option>
                    </select>
                  </td>
                  <td className="px-2 py-2">
                    <Input value={l.amount_expr} onChange={(e) => updateLine(idx, { amount_expr: e.target.value })} placeholder="{مبلغ}" className="h-10" />
                  </td>
                  <td className="px-2 py-2">
                    <Input value={l.description_expr} onChange={(e) => updateLine(idx, { description_expr: e.target.value })} placeholder="مثلاً: اجاره {ماه}" className="h-10" />
                  </td>
                  <td className="px-2 py-2">
                    <button
                      type="button"
                      onClick={() => removeLine(idx)}
                      disabled={lines.length <= 2}
                      className="w-7 h-10 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] disabled:opacity-30 disabled:cursor-not-allowed"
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
          {isEdit ? 'ذخیره تغییرات' : 'ذخیره قالب'}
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
