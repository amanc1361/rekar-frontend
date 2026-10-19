'use client';

// فیلدهای اختصاصی اسناد: ورود مقدار در فرم سند و تعریف فیلدها (صفحه‌ی قالب‌های چاپ)

import { useCallback, useEffect, useState, useTransition } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import type { DocType } from '@/features/printtemplates/types';
import { deleteFieldDefAction, getFieldValuesAction, listFieldDefsAction, saveFieldDefAction, saveFieldValuesAction, type CustomFieldDef } from './actions';

const TYPE_LABEL = { text: 'متن', number: 'عدد', date: 'تاریخ' } as const;

/** فیلدهای فعال نوع سند + مقدارهای سند (در ویرایش)؛ save پس از ذخیره‌ی خود سند */
export function useCustomFields(tenantId: string, docType: DocType, docId?: string) {
  const [defs, setDefs] = useState<CustomFieldDef[]>([]);
  const [vals, setVals] = useState<Record<string, string>>({});
  useEffect(() => {
    listFieldDefsAction(tenantId, docType).then((r) => { if (r.status === 'success') setDefs(r.data.filter((d) => d.is_active)); });
    if (docId) getFieldValuesAction(tenantId, docType, docId).then((r) => { if (r.status === 'success') setVals(r.data); });
  }, [tenantId, docType, docId]);
  const setVal = useCallback((id: string, v: string) => setVals((p) => ({ ...p, [id]: v })), []);
  const save = useCallback(async (id: string) => (defs.length ? saveFieldValuesAction(tenantId, docType, id, vals) : { status: 'success' as const, data: undefined }), [defs.length, tenantId, docType, vals]);
  return { defs, vals, setVal, save };
}

export function CustomFieldsInputs({ defs, vals, setVal }: { defs: CustomFieldDef[]; vals: Record<string, string>; setVal: (id: string, v: string) => void }) {
  if (defs.length === 0) return null;
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
      {defs.map((d) => (
        <FormField key={d.id} label={d.label} htmlFor={`cf_${d.id}`}>
          {d.field_type === 'date' ? (
            <JalaliDateInput value={vals[d.id] ?? ''} onChange={(v) => setVal(d.id, v)} />
          ) : (
            <Input id={`cf_${d.id}`} value={vals[d.id] ?? ''} inputMode={d.field_type === 'number' ? 'decimal' : undefined}
              dir={d.field_type === 'number' ? 'ltr' : undefined}
              onChange={(e) => setVal(d.id, d.field_type === 'number' ? e.target.value.replace(/[^\d.۰-۹]/g, '') : e.target.value)} />
          )}
        </FormField>
      ))}
    </div>
  );
}

/** تعریف فیلدهای اختصاصی یک نوع سند */
export function CustomFieldsPanel({ tenantId, docType, docLabel, canEdit }: { tenantId: string; docType: DocType; docLabel: string; canEdit: boolean }) {
  const [defs, setDefs] = useState<CustomFieldDef[]>([]);
  const [label, setLabel] = useState('');
  const [type, setType] = useState<CustomFieldDef['field_type']>('text');
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const load = useCallback(() => listFieldDefsAction(tenantId, docType).then((r) => { if (r.status === 'success') setDefs(r.data); }), [tenantId, docType]);
  useEffect(() => { void load(); }, [load]);
  const run = (fn: () => Promise<{ status: 'success' | 'error'; message?: string }>) => start(async () => {
    setError(null);
    const r = await fn();
    if (r.status === 'error') return setError(r.message ?? 'خطا');
    await load();
  });
  const add = () => {
    if (!label.trim()) return;
    run(async () => {
      const r = await saveFieldDefAction(tenantId, null, { doc_type: docType, label: label.trim(), field_type: type, sort_order: defs.length, is_active: true });
      if (r.status === 'success') setLabel('');
      return r;
    });
  };
  const update = (d: CustomFieldDef, patch: Partial<CustomFieldDef>) => run(() => saveFieldDefAction(tenantId, d.id, { ...d, ...patch }));
  const move = (i: number, j: number) => {
    if (j < 0 || j >= defs.length) return;
    const a = defs[i], b = defs[j];
    run(async () => {
      const r1 = await saveFieldDefAction(tenantId, a.id, { ...a, sort_order: j });
      if (r1.status === 'error') return r1;
      return saveFieldDefAction(tenantId, b.id, { ...b, sort_order: i });
    });
  };
  return (
    <Card><CardContent className="space-y-3 p-4">
      <div>
        <h2 className="font-semibold">فیلدهای اختصاصی {docLabel}</h2>
        <p className="mt-0.5 text-xs text-[var(--text-tertiary)]">مثل شماره بارنامه، نام راننده یا شماره سفارش — در فرم سند وارد و در چاپ (طبق تنظیم قالب) نمایش داده می‌شوند.</p>
      </div>
      {error && <Alert variant="danger">{error}</Alert>}
      {defs.length > 0 && (
        <ul className="divide-y divide-[var(--border-secondary)] rounded-lg border border-[var(--border-secondary)]">
          {defs.map((d, i) => (
            <li key={d.id} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm">
              <span className={`font-medium ${d.is_active ? '' : 'text-[var(--text-tertiary)] line-through'}`}>{d.label}</span>
              <Badge size="sm">{TYPE_LABEL[d.field_type]}</Badge>
              {canEdit && (
                <span className="ms-auto flex items-center gap-1">
                  <label className="flex items-center gap-1 text-xs"><input type="checkbox" className="h-4 w-4" checked={d.is_active} onChange={(e) => update(d, { is_active: e.target.checked })} /> فعال</label>
                  <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0 || pending} aria-label={`بالاتر ${d.label}`} className="rounded p-1 hover:bg-[var(--interactive-hover)] disabled:opacity-30"><ArrowUp size={13} /></button>
                  <button type="button" onClick={() => move(i, i + 1)} disabled={i === defs.length - 1 || pending} aria-label={`پایین‌تر ${d.label}`} className="rounded p-1 hover:bg-[var(--interactive-hover)] disabled:opacity-30"><ArrowDown size={13} /></button>
                  <button type="button" disabled={pending} aria-label={`حذف ${d.label}`} className="rounded p-1 hover:bg-[var(--interactive-hover)]"
                    onClick={async () => { if (await confirmAction(`فیلد «${d.label}» حذف شود؟ مقدارهای ثبت‌شده‌ی آن در اسناد دیگر نمایش داده نمی‌شوند.`)) run(() => deleteFieldDefAction(tenantId, d.id)); }}><Trash2 size={13} /></button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {canEdit && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="min-w-[14rem] flex-1"><FormField label="عنوان فیلد جدید" htmlFor="cf_new"><Input id="cf_new" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="مثلاً: شماره بارنامه" /></FormField></div>
          <select value={type} onChange={(e) => setType(e.target.value as CustomFieldDef['field_type'])} aria-label="نوع فیلد"
            className="h-10 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm">
            {Object.entries(TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
          <Button onClick={add} loading={pending} disabled={!label.trim()} iconStart={<Plus size={14} />}>افزودن فیلد</Button>
        </div>
      )}
    </CardContent></Card>
  );
}
