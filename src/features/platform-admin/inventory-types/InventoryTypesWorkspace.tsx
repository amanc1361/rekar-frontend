'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { Link2, Lock, Pencil, Plus } from 'lucide-react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import type { PostingDocumentType } from '@/features/platform-admin/posting/types';
import type { Direction, MappingField, TransactionType, ValueSource } from '@/features/inventory/transactions/types';
import { AMOUNT_SOURCES, DIRECTION_LABEL, VALUE_SOURCE_LABELS } from '@/features/inventory/transactions/types';
import { getMappingsAction, saveInventoryTypeAction, saveMappingsAction, type InventoryTypeInput } from './actions';

const selectCls = 'h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm disabled:opacity-60';

/** انواع عملیات انبار (رسید و حواله) و نگاشت حسابداری‌شان */
export function InventoryTypesWorkspace({ types, docTypes }: { types: TransactionType[]; docTypes: PostingDocumentType[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<TransactionType | 'new' | null>(null);
  const [mapping, setMapping] = useState<TransactionType | null>(null);
  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button type="button" variant="primary" iconStart={<Plus size={15} />} onClick={() => setEditing('new')}>نوع جدید</Button>
      </div>
      {(['receipt', 'issue'] as Direction[]).map((dir) => (
        <section key={dir} className="overflow-hidden rounded-xl border border-[var(--border-primary)]">
          <h2 className="bg-[var(--bg-secondary)] px-4 py-2.5 text-sm font-semibold">انواع {DIRECTION_LABEL[dir]}</h2>
          <table className="w-full text-sm">
            <tbody>
              {types.filter((t) => t.direction === dir).map((t) => (
                <tr key={t.id} className={`border-t border-[var(--border-primary)] ${t.is_active ? '' : 'opacity-50'}`}>
                  <td className="px-4 py-2 font-medium">{t.title}</td>
                  <td className="px-4 py-2 font-mono text-xs text-[var(--text-secondary)]" dir="ltr">{t.code}{t.in_use && <Lock size={11} className="ms-1 inline" />}</td>
                  <td className="px-4 py-2 font-mono text-xs" dir="ltr">{t.requires_accounting ? t.accounting_document_code : <span className="text-[var(--text-tertiary)]">بدون ثبت حسابداری</span>}</td>
                  <td className="px-4 py-2 text-xs text-[var(--text-secondary)]">
                    {[t.requires_counterparty && 'طرف مقابل', t.requires_project && 'پروژه', t.requires_cost_center && 'مرکز هزینه', t.requires_destination_warehouse && 'انبار مقصد (انتقال)', t.is_system && 'سیستمی'].filter(Boolean).join('، ')}
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex justify-end gap-1">
                      {t.requires_accounting && <button type="button" onClick={() => setMapping(t)} className="flex h-8 items-center gap-1 rounded px-2 text-xs hover:bg-[var(--bg-secondary)]"><Link2 size={13} /> نگاشت</button>}
                      <button type="button" onClick={() => setEditing(t)} className="flex h-8 items-center gap-1 rounded px-2 text-xs hover:bg-[var(--bg-secondary)]"><Pencil size={13} /> ویرایش</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
      {editing && <TypeDialog type={editing === 'new' ? null : editing} docTypes={docTypes} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); router.refresh(); }} />}
      {mapping && <MappingDialog type={mapping} onClose={() => setMapping(null)} />}
    </div>
  );
}

function Dialog({ title, children, onClose }: { title: string; children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onMouseDown={onClose}>
      <div className="w-full max-w-xl rounded-xl bg-[var(--bg-elevated,var(--bg-primary))] shadow-xl" onMouseDown={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <h2 className="border-b border-[var(--border-primary)] px-5 py-3 font-semibold">{title}</h2>
        <div className="space-y-4 p-5">{children}</div>
      </div>
    </div>
  );
}

function TypeDialog({ type, docTypes, onClose, onSaved }: { type: TransactionType | null; docTypes: PostingDocumentType[]; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<InventoryTypeInput>(type ? (({ requires_destination_warehouse: _d, is_system: _s, ...rest }) => rest)(type) : {
    code: '', title: '', direction: 'receipt', accounting_document_type_id: null, requires_accounting: true,
    requires_counterparty: false, requires_project: false, requires_cost_center: false, is_active: true, sort_order: 0,
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const locked = !!type?.in_use;
  const set = <K extends keyof InventoryTypeInput>(k: K, v: InventoryTypeInput[K]) => setF((s) => ({ ...s, [k]: v }));
  const save = () => start(async () => {
    const r = await saveInventoryTypeAction(type?.id ?? null, f);
    if (r.status === 'error') return setError(r.message);
    onSaved();
  });
  return (
    <Dialog title={type ? `ویرایش «${type.title}»` : 'نوع عملیات جدید'} onClose={onClose}>
      {error && <Alert variant="danger">{error}</Alert>}
      {locked && <p className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]"><Lock size={12} /> این نوع در سند استفاده شده؛ کد و جهت تغییرناپذیرند.</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="عنوان" required htmlFor="it_title"><Input id="it_title" value={f.title} onChange={(e) => set('title', e.target.value)} /></FormField>
        <FormField label="کد (کلید ثابت)" required htmlFor="it_code" hint="حروف لاتین بزرگ، ارقام و _">
          <Input id="it_code" dir="ltr" value={f.code} disabled={locked} onChange={(e) => set('code', e.target.value.toUpperCase())} />
        </FormField>
        <FormField label="جهت" required htmlFor="it_dir">
          <select id="it_dir" className={selectCls} value={f.direction} disabled={locked} onChange={(e) => set('direction', e.target.value as Direction)}>
            <option value="receipt">رسید</option><option value="issue">حواله</option>
          </select>
        </FormField>
        <FormField label="ترتیب" htmlFor="it_sort"><Input id="it_sort" type="number" dir="ltr" value={String(f.sort_order)} onChange={(e) => set('sort_order', Number(e.target.value) || 0)} /></FormField>
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.requires_accounting} onChange={(e) => set('requires_accounting', e.target.checked)} /> ثبت حسابداری دارد</label>
      {f.requires_accounting && (
        <FormField label="نوع سند حسابداری" required htmlFor="it_doc">
          <select id="it_doc" className={selectCls} value={f.accounting_document_type_id ?? ''} onChange={(e) => set('accounting_document_type_id', e.target.value || null)}>
            <option value="">— انتخاب —</option>
            {docTypes.map((d) => <option key={d.id} value={d.id}>{d.code} — {d.title}</option>)}
          </select>
        </FormField>
      )}
      <div className="flex flex-wrap gap-5 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.requires_counterparty} onChange={(e) => set('requires_counterparty', e.target.checked)} /> طرف مقابل الزامی</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.requires_project} onChange={(e) => set('requires_project', e.target.checked)} /> پروژه الزامی</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.requires_cost_center} onChange={(e) => set('requires_cost_center', e.target.checked)} /> مرکز هزینه الزامی</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_active} onChange={(e) => set('is_active', e.target.checked)} /> فعال</label>
      </div>
      <div className="flex justify-end gap-2 border-t border-[var(--border-primary)] pt-4">
        <Button type="button" variant="ghost" onClick={onClose}>انصراف</Button>
        <Button type="button" variant="primary" loading={pending} onClick={save}>ذخیره</Button>
      </div>
    </Dialog>
  );
}

/** نگاشت: کلیدها از قرارداد حسابداری (کاربر تایپ نمی‌کند)؛ منبع از فهرست، فیلترشده با نوع فیلد */
function MappingDialog({ type, onClose }: { type: TransactionType; onClose: () => void }) {
  const [fields, setFields] = useState<MappingField[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  useEffect(() => {
    let alive = true;
    getMappingsAction(type.id).then((r) => alive && (r.status === 'success' ? setFields(r.data.fields) : setError(r.message)));
    return () => { alive = false; };
  }, [type.id]);
  const save = () => start(async () => {
    setSaved(false);
    const r = await saveMappingsAction(type.id, (fields ?? []).filter((m) => m.value_source).map((m) => ({ field_id: m.field_id, value_source: m.value_source! })));
    if (r.status === 'error') return setError(r.message);
    setFields(r.data.fields);
    setSaved(true);
  });
  return (
    <Dialog title={`نگاشت حسابداری «${type.title}» — ${type.accounting_document_code}`} onClose={onClose}>
      {error && <Alert variant="danger">{error}</Alert>}
      {saved && <Alert variant="success">ذخیره شد</Alert>}
      {fields === null && !error && <p className="text-sm text-[var(--text-tertiary)]">در حال بارگذاری قرارداد…</p>}
      {fields?.length === 0 && <p className="text-sm text-[var(--text-tertiary)]">قرارداد این نوع سند حسابداری فیلدی ندارد.</p>}
      {fields?.map((m, i) => {
        const options = (Object.keys(VALUE_SOURCE_LABELS) as ValueSource[]).filter((s) => (m.field_type === 'amount') === AMOUNT_SOURCES.includes(s));
        return (
          <div key={m.field_id} className="grid grid-cols-[1fr_1fr] items-center gap-3">
            <div>
              <div className="font-mono text-xs" dir="ltr">{m.key}</div>
              <div className="text-xs text-[var(--text-tertiary)]">{m.title} — {m.field_type === 'amount' ? 'مبلغ' : 'تفصیلی'}{m.required ? ' — الزامی' : ''}</div>
            </div>
            <select className={selectCls} value={m.value_source ?? ''} onChange={(e) => setFields(fields.map((x, j) => (j === i ? { ...x, value_source: (e.target.value || null) as ValueSource | null } : x)))}>
              <option value="">— بدون نگاشت —</option>
              {options.map((s) => <option key={s} value={s}>{VALUE_SOURCE_LABELS[s]}</option>)}
            </select>
          </div>
        );
      })}
      <div className="flex justify-end gap-2 border-t border-[var(--border-primary)] pt-4">
        <Button type="button" variant="ghost" onClick={onClose}>بستن</Button>
        <Button type="button" variant="primary" loading={pending} disabled={!fields} onClick={save}>ذخیره‌ی نگاشت</Button>
      </div>
    </Dialog>
  );
}
