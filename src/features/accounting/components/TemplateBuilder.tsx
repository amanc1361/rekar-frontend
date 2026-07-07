'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2, Info } from 'lucide-react';
import {
  Alert, Button, FormField, Input,
} from '@/components/ui';
import { cn, toFa } from '@/lib/utils';
import { AccountPicker } from './AccountPicker';
import { MoneyInput } from './MoneyInput';
import { createTemplateAction, updateTemplateAction } from '../actions';
import type { CreateTemplateInput } from '../api';
import type { EntryTemplate, LedgerAccount } from '@/types/api';

// ── مدل‌های داخلی ─────────────────────────────────────────────────

type VarRow = {
  rowKey: string;
  key: string;   // کلید پایدار (توکن داخلی) — از دید کاربر پنهان است
  name: string;  // نام قابل‌مشاهده‌ی متغیر
  type: 'number' | 'text' | 'date';
  required: boolean;
};

type AmountMode = 'var' | 'fixed' | 'raw';

type LineRow = {
  rowKey: string;
  account: LedgerAccount | null;
  side: 'debit' | 'credit';
  amountMode: AmountMode;
  amountVarKey: string;  // وقتی mode === 'var'
  amountFixed: string;   // وقتی mode === 'fixed' (decimal string)
  amountRaw: string;     // وقتی mode === 'raw' (عبارت قدیمی/پیشرفته)
  descDisplay: string;   // شرح به «شکل نام» — یعنی {نام متغیر}
};

let rowSeq = 0;
const nextRowKey = () => `r${rowSeq++}`;

let varSeq = 0;
function freshVarKey(existing: Set<string>): string {
  let k: string;
  do { k = `v${varSeq++}`; } while (existing.has(k));
  return k;
}

const newVar = (existing: Set<string>): VarRow => ({
  rowKey: nextRowKey(),
  key: freshVarKey(existing),
  name: '',
  type: 'number',
  required: true,
});

const newLine = (): LineRow => ({
  rowKey: nextRowKey(),
  account: null,
  side: 'debit',
  amountMode: 'var',
  amountVarKey: '',
  amountFixed: '',
  amountRaw: '',
  descDisplay: '',
});

// تجزیه‌ی amount_expr ذخیره‌شده به حالت انتخابگر
function parseAmount(expr: string, varKeys: Set<string>): Pick<LineRow, 'amountMode' | 'amountVarKey' | 'amountFixed' | 'amountRaw'> {
  const t = (expr ?? '').trim();
  const m = t.match(/^\{([^}]+)\}$/);
  if (m && varKeys.has(m[1].trim())) {
    return { amountMode: 'var', amountVarKey: m[1].trim(), amountFixed: '', amountRaw: '' };
  }
  if (/^\d+(\.\d+)?$/.test(t)) {
    return { amountMode: 'fixed', amountVarKey: '', amountFixed: t, amountRaw: '' };
  }
  // عبارت قدیمی/فرمولی که قابل‌تجزیه به حالت ساده نیست — گم نشود
  return { amountMode: t ? 'raw' : 'var', amountVarKey: '', amountFixed: '', amountRaw: t };
}

// همه‌ی توکن‌های {...} داخل یک عبارت
function extractTokens(expr: string): string[] {
  const out: string[] = [];
  const re = /\{([^}]+)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(expr)) !== null) out.push(m[1].trim());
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
 * جریان کاربر:
 *   ۱. نام قالب
 *   ۲. متغیرها: مقادیری که هنگام استفاده پر می‌شوند (مثل «مبلغ»، «ماه»)
 *   ۳. ردیف‌ها: هر ردیف = سرفصل + بدهکار/بستانکار + مبلغ (متغیر یا عدد ثابت) + شرح
 */
export function TemplateBuilder({ tenantId, initialTemplate, initialAccounts }: Props) {
  const router = useRouter();
  const isEdit = !!initialTemplate;
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const descRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const [name, setName] = useState(initialTemplate?.name ?? '');
  const [description, setDescription] = useState(initialTemplate?.description ?? '');

  const [variables, setVariables] = useState<VarRow[]>(() => {
    if (initialTemplate && initialTemplate.variables.length > 0) {
      // کلیدهای موجود را حفظ می‌کنیم تا قالب‌های قدیمی نشکنند
      const used = new Set(initialTemplate.variables.map((v) => v.key));
      // varSeq را جلوتر از هر v# موجود ببریم تا کلید جدید تکراری نشود
      for (const v of initialTemplate.variables) {
        const mm = v.key.match(/^v(\d+)$/);
        if (mm) varSeq = Math.max(varSeq, Number(mm[1]) + 1);
      }
      void used;
      return initialTemplate.variables.map((v) => ({
        rowKey: nextRowKey(),
        key: v.key,
        name: v.label || v.key,
        type: v.type,
        required: v.required,
      }));
    }
    return [newVar(new Set())];
  });

  const [lines, setLines] = useState<LineRow[]>(() => {
    if (initialTemplate && initialTemplate.template_data.length > 0) {
      const varKeys = new Set(initialTemplate.variables.map((v) => v.key));
      // نگاشت کلید → نام برای نمایش شرح به‌صورت خوانا
      const keyToName = new Map(initialTemplate.variables.map((v) => [v.key, v.label || v.key]));
      return initialTemplate.template_data.map((l) => {
        let disp = l.description_expr ?? '';
        for (const [k, nm] of keyToName) disp = disp.split(`{${k}}`).join(`{${nm}}`);
        return {
          rowKey: nextRowKey(),
          account: initialAccounts?.[l.account_code] ?? null,
          side: l.side,
          ...parseAmount(l.amount_expr, varKeys),
          descDisplay: disp,
        };
      });
    }
    return [newLine(), newLine()];
  });

  // متغیرهای دارای نام (قابل‌استفاده)
  const namedVars = variables.filter((v) => v.name.trim());

  // ── هندلرها ─────────────────────────────────────────────────────

  function updateVar(idx: number, patch: Partial<Pick<VarRow, 'type' | 'required'>>) {
    setVariables((prev) => prev.map((v, i) => (i === idx ? { ...v, ...patch } : v)));
  }

  // تغییر نام متغیر: توکن‌های {نام قبلی} در شرح‌ها هم به‌روز می‌شوند
  function renameVar(idx: number, name: string) {
    const old = variables[idx];
    setVariables((prev) => prev.map((v, i) => (i === idx ? { ...v, name } : v)));
    if (old && old.name.trim() && name !== old.name) {
      const oldTok = `{${old.name}}`;
      const newTok = `{${name}}`;
      setLines((prev) => prev.map((l) => ({ ...l, descDisplay: l.descDisplay.split(oldTok).join(newTok) })));
    }
  }

  function removeVar(idx: number) {
    const removed = variables[idx];
    setVariables((prev) => prev.filter((_, i) => i !== idx));
    if (removed) {
      const tok = `{${removed.name}}`;
      setLines((prev) => prev.map((l) => ({
        ...l,
        amountVarKey: l.amountVarKey === removed.key ? '' : l.amountVarKey,
        descDisplay: removed.name.trim() ? l.descDisplay.split(tok).join('') : l.descDisplay,
      })));
    }
  }

  function addVar() {
    setVariables((prev) => [...prev, newVar(new Set(prev.map((v) => v.key)))]);
  }

  function updateLine(idx: number, patch: Partial<LineRow>) {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  }

  function removeLine(idx: number) {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((_, i) => i !== idx));
  }

  // درج {نام متغیر} در محل مکان‌نمای فیلد شرح
  function insertVarIntoDesc(rowKey: string, varName: string) {
    const token = `{${varName}}`;
    const el = descRefs.current[rowKey];
    setLines((prev) => prev.map((l) => {
      if (l.rowKey !== rowKey) return l;
      let val = l.descDisplay;
      if (el && document.activeElement === el && el.selectionStart != null) {
        const s = el.selectionStart;
        const e = el.selectionEnd ?? s;
        val = val.slice(0, s) + token + val.slice(e);
      } else {
        val = val + token;
      }
      return { ...l, descDisplay: val };
    }));
    requestAnimationFrame(() => el?.focus());
  }

  // ── سریالایز ────────────────────────────────────────────────────

  function serializeAmount(l: LineRow): string {
    if (l.amountMode === 'var') return l.amountVarKey ? `{${l.amountVarKey}}` : '';
    if (l.amountMode === 'fixed') return l.amountFixed.trim();
    return l.amountRaw.trim();
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) { setError('نام قالب الزامی است'); return; }
    if (lines.length < 2) { setError('قالب حداقل ۲ ردیف باید داشته باشد'); return; }

    // متغیرها: نام یکتا
    const nameSeen = new Set<string>();
    for (const v of namedVars) {
      const nm = v.name.trim();
      if (nameSeen.has(nm)) { setError('نام متغیر «' + nm + '» تکراری است'); return; }
      nameSeen.add(nm);
    }
    const validKeys = new Set(namedVars.map((v) => v.key));
    const nameToKey = new Map(namedVars.map((v) => [v.name.trim(), v.key]));

    for (const [idx, line] of lines.entries()) {
      const n = toFa(idx + 1);
      if (!line.account) { setError('ردیف ' + n + ': سرفصل را انتخاب کنید'); return; }

      if (line.amountMode === 'var') {
        if (!line.amountVarKey || !validKeys.has(line.amountVarKey)) {
          setError('ردیف ' + n + ': متغیر مبلغ را انتخاب کنید');
          return;
        }
      } else if (line.amountMode === 'fixed') {
        const num = Number(line.amountFixed);
        if (!line.amountFixed.trim() || !isFinite(num) || num <= 0) {
          setError('ردیف ' + n + ': مبلغ ثابت را وارد کنید');
          return;
        }
      } else {
        if (!line.amountRaw.trim()) { setError('ردیف ' + n + ': عبارت مبلغ را وارد کنید'); return; }
      }
    }

    // شرح: {نام} → {کلید}؛ توکن‌های ناشناخته دست‌نخورده می‌مانند (خطا نمی‌دهیم)
    const serializeDesc = (disp: string): string => {
      let out = disp;
      for (const tok of extractTokens(disp)) {
        const key = nameToKey.get(tok);
        if (key) out = out.split(`{${tok}}`).join(`{${key}}`);
      }
      return out;
    };

    const input: CreateTemplateInput = {
      name: name.trim(),
      description: description.trim() || undefined,
      template_data: lines.map((l) => ({
        account_code: l.account!.code,
        side: l.side,
        amount_expr: serializeAmount(l),
        description_expr: serializeDesc(l.descDisplay).trim(),
        dimension_defaults: [],
      })),
      variables: namedVars.map((v) => ({
        key: v.key,
        label: v.name.trim(),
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

  // ── UI ──────────────────────────────────────────────────────────

  const selectCls = cn('h-9 w-full rounded-md border bg-[var(--bg-primary)] px-2 text-sm border-[var(--border-primary)]');

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <Alert variant="danger">{error}</Alert>}

      {/* راهنما */}
      <div className="flex gap-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3 text-xs leading-6 text-[var(--text-secondary)]">
        <Info size={16} className="mt-0.5 shrink-0 text-[var(--text-tertiary)]" />
        <div>
          <span className="font-medium text-[var(--text-primary)]">قالب سند چطور کار می‌کند؟ </span>
          «متغیر» مقداری است که هنگام <span className="font-medium">استفاده</span> از قالب پر می‌کنید — مثل مبلغ یا نام ماه.
          ابتدا متغیرهای موردنیاز را بسازید، سپس در هر ردیف مشخص کنید مبلغ از کدام متغیر می‌آید یا یک عدد ثابت است.
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField label="نام قالب" required htmlFor="t_name">
          <Input id="t_name" value={name} onChange={(e) => setName(e.target.value)} placeholder="پرداخت اجاره ماهانه" required />
        </FormField>
        <FormField label="توضیحات قالب" htmlFor="t_desc">
          <Input id="t_desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="اختیاری" />
        </FormField>
      </div>

      {/* متغیرها */}
      <div className="space-y-2">
        <div>
          <h3 className="text-sm font-medium text-[var(--text-primary)]">۱. متغیرهای قالب</h3>
          <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
            مقادیری که هنگام استفاده از قالب پرسیده می‌شوند. اگر قالب فقط اعداد ثابت دارد، این بخش را خالی بگذارید.
          </p>
        </div>
        <div className="rounded-md border border-[var(--border-primary)] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-2 py-2 text-start">نام متغیر</th>
                <th className="px-2 py-2 text-start w-32">نوع مقدار</th>
                <th className="px-2 py-2 text-start w-20">الزامی</th>
                <th className="px-2 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {variables.length === 0 && (
                <tr><td colSpan={4} className="px-2 py-4 text-center text-xs text-[var(--text-tertiary)]">هیچ متغیری تعریف نشده است</td></tr>
              )}
              {variables.map((v, idx) => (
                <tr key={v.rowKey} className="border-b border-[var(--border-primary)] last:border-0">
                  <td className="px-2 py-2">
                    <Input value={v.name} onChange={(e) => renameVar(idx, e.target.value)} placeholder="مثلاً: مبلغ اجاره" className="h-9" />
                  </td>
                  <td className="px-2 py-2">
                    <select value={v.type} onChange={(e) => updateVar(idx, { type: e.target.value as VarRow['type'] })} className={selectCls}>
                      <option value="number">عدد (مبلغ)</option>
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
        <Button type="button" variant="ghost" size="sm" iconStart={<Plus size={12} />} onClick={addVar}>
          افزودن متغیر
        </Button>
      </div>

      {/* ردیف‌ها */}
      <div className="space-y-2">
        <div>
          <h3 className="text-sm font-medium text-[var(--text-primary)]">۲. ردیف‌های قالب</h3>
          <p className="text-xs text-[var(--text-tertiary)] mt-0.5">
            هر ردیف یک طرف سند است. مبلغ هر ردیف را از یک متغیر انتخاب کنید یا عدد ثابت بگذارید.
          </p>
        </div>
        <div className="rounded-md border border-[var(--border-primary)] overflow-x-auto">
          <table className="w-full text-sm" style={{ minWidth: 820 }}>
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr className="border-b border-[var(--border-primary)]">
                <th className="px-2 py-2 text-start" style={{ width: 260 }}>سرفصل</th>
                <th className="px-2 py-2 text-start w-24">سمت</th>
                <th className="px-2 py-2 text-start" style={{ width: 230 }}>مبلغ</th>
                <th className="px-2 py-2 text-start">شرح</th>
                <th className="px-2 py-2 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, idx) => (
                <tr key={l.rowKey} className="border-b border-[var(--border-primary)] last:border-0 align-top">
                  <td className="px-2 py-2">
                    <AccountPicker tenantId={tenantId} value={l.account} onChange={(acc) => updateLine(idx, { account: acc })} postableOnly />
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

                  {/* مبلغ: انتخابگر حالت + مقدار */}
                  <td className="px-2 py-2">
                    <div className="space-y-1.5">
                      <select
                        value={l.amountMode}
                        onChange={(e) => updateLine(idx, { amountMode: e.target.value as AmountMode })}
                        className={cn('h-9 w-full rounded-md border bg-[var(--bg-primary)] px-2 text-sm border-[var(--border-primary)]')}
                      >
                        <option value="var">از متغیر</option>
                        <option value="fixed">عدد ثابت</option>
                        {l.amountMode === 'raw' && <option value="raw">عبارت پیشرفته</option>}
                      </select>

                      {l.amountMode === 'var' ? (
                        namedVars.length === 0 ? (
                          <div className="h-9 flex items-center rounded-md border border-dashed border-[var(--border-primary)] px-2 text-xs text-[var(--text-tertiary)]">
                            ابتدا یک متغیر بسازید
                          </div>
                        ) : (
                          <select
                            value={l.amountVarKey}
                            onChange={(e) => updateLine(idx, { amountVarKey: e.target.value })}
                            className={cn('h-9 w-full rounded-md border bg-[var(--bg-primary)] px-2 text-sm border-[var(--border-primary)]')}
                          >
                            <option value="">— انتخاب متغیر —</option>
                            {namedVars.map((v) => (
                              <option key={v.key} value={v.key}>{v.name.trim()}</option>
                            ))}
                          </select>
                        )
                      ) : l.amountMode === 'fixed' ? (
                        <MoneyInput value={l.amountFixed} onChange={(val) => updateLine(idx, { amountFixed: val })} className="h-9" />
                      ) : (
                        <Input
                          value={l.amountRaw}
                          onChange={(e) => updateLine(idx, { amountRaw: e.target.value })}
                          placeholder="{v0}"
                          dir="ltr"
                          className="h-9"
                        />
                      )}
                    </div>
                  </td>

                  {/* شرح: متن + چیپ‌های درج متغیر */}
                  <td className="px-2 py-2">
                    <div className="space-y-1.5">
                      <Input
                        ref={(el) => { descRefs.current[l.rowKey] = el; }}
                        value={l.descDisplay}
                        onChange={(e) => updateLine(idx, { descDisplay: e.target.value })}
                        placeholder="مثلاً: اجاره {ماه}"
                        className="h-9"
                      />
                      {namedVars.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-[10px] text-[var(--text-tertiary)]">درج:</span>
                          {namedVars.map((v) => (
                            <button
                              key={v.key}
                              type="button"
                              onClick={() => insertVarIntoDesc(l.rowKey, v.name.trim())}
                              className="rounded bg-[var(--bg-secondary)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--bg-tertiary)] hover:text-[var(--text-primary)]"
                            >
                              {v.name.trim()}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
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
}
