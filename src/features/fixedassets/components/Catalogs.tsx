'use client';

// تعریف پایه: گروه‌های دارایی (هر گروه تفصیلی حسابداری خودش را دارد)، محل‌های استقرار، تحویل‌گیرندگان

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { toFa } from '@/lib/utils';
import {
  deleteCategoryAction, deleteCustodianAction, deleteLocationAction, saveCategoryAction, saveCustodianAction, saveLocationAction, seedCategoriesAction,
} from '../actions';
import type { Category, Custodian, Location, Method } from '../types';
import { METHOD } from './labels';
import { DetailSelect, FADialog, NativeSelect } from './ui';

function useAction() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ status: 'success' | 'error'; message?: string }>, after?: () => void) => {
    setError(null);
    start(async () => {
      const r = await fn();
      if (r.status === 'error') return setError(r.message ?? 'خطا');
      after?.();
      router.refresh();
    });
  };
  return { error, setError, pending, run };
}

// ── گروه‌ها ──

export function CategoriesManager({ tenantId, items, canEdit }: { tenantId: string; items: Category[]; canEdit: boolean }) {
  const { error, pending, run } = useAction();
  const [edit, setEdit] = useState<Category | 'new' | null>(null);
  const del = async (c: Category) => {
    if (await confirmAction(`گروه «${c.name}» و تفصیلی حسابداری‌اش حذف شود؟`)) run(() => deleteCategoryAction(tenantId, c.id));
  };
  return (
    <div className="space-y-4">
      {error && <Alert variant="danger">{error}</Alert>}
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setEdit('new')} iconStart={<Plus size={14} />}>گروه جدید</Button>
          <Button variant="outline" loading={pending} iconStart={<Sparkles size={14} />}
            onClick={() => run(() => seedCategoriesAction(tenantId))}>ایجاد گروه‌های متداول</Button>
        </div>
      )}
      <Card><CardContent className="p-0">
        {items.length === 0 ? <p className="p-10 text-center text-sm text-[var(--text-tertiary)]">گروهی تعریف نشده؛ «ایجاد گروه‌های متداول» زمین، ساختمان، ماشین‌آلات، وسایل نقلیه، اثاثیه و… را می‌سازد.</p> : (
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]"><tr>
              <th className="px-4 py-3 text-right font-medium">کد</th><th className="text-right font-medium">نام</th><th className="text-right font-medium">تفصیلی حسابداری</th>
              <th className="text-right font-medium">روش</th><th className="text-right font-medium">عمر پیش‌فرض</th><th className="text-right font-medium">اسقاط</th>
              <th className="text-right font-medium">دارایی‌ها</th><th className="text-right font-medium">وضعیت</th><th />
            </tr></thead>
            <tbody>{items.map((c) => (
              <tr key={c.id} className="border-t border-[var(--border-secondary)]">
                <td className="px-4 py-2.5 tabular-nums">{c.code}</td><td className="font-medium">{c.name}</td>
                <td className="tabular-nums text-xs">{toFa(c.accounting_detail_code)}</td>
                <td>{METHOD[c.default_method]}{c.default_method === 'declining_balance' ? ` ${toFa(Number(c.default_declining_rate))}٪` : ''}</td>
                <td>{c.default_method === 'none' ? '—' : `${toFa(c.default_useful_life_months)} ماه`}</td>
                <td>{Number(c.default_salvage_percent) ? `${toFa(Number(c.default_salvage_percent))}٪` : '—'}</td>
                <td className="tabular-nums">{toFa(c.asset_count)}</td>
                <td>{c.is_active ? <Badge size="sm" variant="success">فعال</Badge> : <Badge size="sm">غیرفعال</Badge>}</td>
                <td className="px-3 text-end">{canEdit && <span className="inline-flex gap-1">
                  <Button size="sm" variant="ghost" onClick={() => setEdit(c)} aria-label={`ویرایش ${c.name}`}><Pencil size={13} /></Button>
                  {c.asset_count === 0 && <Button size="sm" variant="ghost" onClick={() => del(c)} aria-label={`حذف ${c.name}`}><Trash2 size={13} /></Button>}
                </span>}</td>
              </tr>))}
            </tbody>
          </table>
        )}
      </CardContent></Card>
      {edit && <CategoryDialog tenantId={tenantId} item={edit === 'new' ? null : edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function CategoryDialog({ tenantId, item, onClose }: { tenantId: string; item: Category | null; onClose: () => void }) {
  const { error, pending, run } = useAction();
  const [f, setF] = useState({
    code: item?.code ?? '', name: item?.name ?? '', default_useful_life_months: String(item?.default_useful_life_months ?? 60),
    default_method: (item?.default_method ?? 'straight_line') as Method, default_declining_rate: item?.default_declining_rate ?? '0',
    default_salvage_percent: item?.default_salvage_percent ?? '0', is_active: item?.is_active ?? true,
  });
  const save = () => run(() => saveCategoryAction(tenantId, item?.id ?? null, { ...f, default_useful_life_months: Number(f.default_useful_life_months) || 60 }), onClose);
  return (
    <FADialog title={item ? `ویرایش گروه ${item.name}` : 'گروه دارایی جدید'} onClose={onClose}>
      {error && <Alert variant="danger">{error}</Alert>}
      <p className="text-xs text-[var(--text-tertiary)]">هر گروه یک تفصیلی حسابداری (نوع «گروه دارایی ثابت») می‌گیرد؛ بهای دارایی، استهلاک انباشته و… با آن ثبت می‌شوند.</p>
      <div className="grid grid-cols-2 gap-4">
        <FormField label="کد" required><Input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} dir="ltr" autoFocus /></FormField>
        <FormField label="نام" required><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></FormField>
        <FormField label="روش استهلاک پیش‌فرض"><NativeSelect value={f.default_method} onChange={(v) => setF({ ...f, default_method: v as Method })}>
          {(Object.keys(METHOD) as Method[]).map((m) => <option key={m} value={m}>{METHOD[m]}</option>)}</NativeSelect></FormField>
        <FormField label="عمر مفید پیش‌فرض (ماه)"><Input inputMode="numeric" value={f.default_useful_life_months} onChange={(e) => setF({ ...f, default_useful_life_months: e.target.value.replace(/\D/g, '') })} dir="ltr" /></FormField>
        {f.default_method === 'declining_balance' && <FormField label="نرخ سالانه‌ی نزولی (٪)"><Input inputMode="decimal" value={f.default_declining_rate} onChange={(e) => setF({ ...f, default_declining_rate: e.target.value })} dir="ltr" /></FormField>}
        <FormField label="درصد ارزش اسقاط"><Input inputMode="decimal" value={f.default_salvage_percent} onChange={(e) => setF({ ...f, default_salvage_percent: e.target.value })} dir="ltr" /></FormField>
        {item && <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} /> فعال</label>}
      </div>
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>انصراف</Button><Button onClick={save} loading={pending}>ثبت</Button></div>
    </FADialog>
  );
}

// ── محل‌ها و تحویل‌گیرندگان ──

export function LocationsManager({ tenantId, locations, custodians, canEdit }: { tenantId: string; locations: Location[]; custodians: Custodian[]; canEdit: boolean }) {
  const { error, run } = useAction();
  const [loc, setLoc] = useState<Location | 'new' | null>(null);
  const [cus, setCus] = useState<Custodian | 'new' | null>(null);
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {error && <div className="lg:col-span-2"><Alert variant="danger">{error}</Alert></div>}
      <Card><CardContent className="space-y-3 p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold">محل‌های استقرار</h2>
          {canEdit && <Button size="sm" onClick={() => setLoc('new')} iconStart={<Plus size={13} />}>محل جدید</Button>}</div>
        <SimpleList rows={locations.map((l) => ({ id: l.id, title: l.name, sub: `${l.code}${l.parent_id ? ` • زیرمجموعه‌ی ${locations.find((x) => x.id === l.parent_id)?.name ?? ''}` : ''}`, count: l.asset_count, active: l.is_active }))}
          canEdit={canEdit} onEdit={(id) => setLoc(locations.find((l) => l.id === id)!)}
          onDelete={async (id) => { if (await confirmAction('این محل حذف شود؟')) run(() => deleteLocationAction(tenantId, id)); }} empty="محلی تعریف نشده (دفتر مرکزی، کارخانه، شعبه، اتاق…)" />
      </CardContent></Card>
      <Card><CardContent className="space-y-3 p-5">
        <div className="flex items-center justify-between"><h2 className="font-semibold">تحویل‌گیرندگان / مسئولان</h2>
          {canEdit && <Button size="sm" onClick={() => setCus('new')} iconStart={<Plus size={13} />}>تحویل‌گیرنده‌ی جدید</Button>}</div>
        <SimpleList rows={custodians.map((c) => ({ id: c.id, title: c.name, sub: c.title, count: c.asset_count, active: c.is_active }))}
          canEdit={canEdit} onEdit={(id) => setCus(custodians.find((c) => c.id === id)!)}
          onDelete={async (id) => { if (await confirmAction('این تحویل‌گیرنده حذف شود؟')) run(() => deleteCustodianAction(tenantId, id)); }} empty="تحویل‌گیرنده‌ای تعریف نشده" />
      </CardContent></Card>
      {loc && <LocationDialog tenantId={tenantId} item={loc === 'new' ? null : loc} all={locations} onClose={() => setLoc(null)} />}
      {cus && <CustodianDialog tenantId={tenantId} item={cus === 'new' ? null : cus} onClose={() => setCus(null)} />}
    </div>
  );
}

function SimpleList({ rows, canEdit, onEdit, onDelete, empty }: {
  rows: { id: string; title: string; sub: string; count: number; active: boolean }[]; canEdit: boolean;
  onEdit: (id: string) => void; onDelete: (id: string) => void; empty: string;
}) {
  if (rows.length === 0) return <p className="text-sm text-[var(--text-tertiary)]">{empty}</p>;
  return (
    <ul className="divide-y divide-[var(--border-secondary)] text-sm">{rows.map((r) => (
      <li key={r.id} className="flex items-center justify-between py-2">
        <div><span className="font-medium">{r.title}</span>{!r.active && <Badge size="sm" className="ms-2">غیرفعال</Badge>}
          {r.sub && <p className="text-xs text-[var(--text-tertiary)]">{r.sub}</p>}</div>
        <span className="flex items-center gap-1 text-xs text-[var(--text-tertiary)]">{toFa(r.count)} دارایی
          {canEdit && <><Button size="sm" variant="ghost" onClick={() => onEdit(r.id)} aria-label={`ویرایش ${r.title}`}><Pencil size={13} /></Button>
            {r.count === 0 && <Button size="sm" variant="ghost" onClick={() => onDelete(r.id)} aria-label={`حذف ${r.title}`}><Trash2 size={13} /></Button>}</>}
        </span>
      </li>))}
    </ul>
  );
}

function LocationDialog({ tenantId, item, all, onClose }: { tenantId: string; item: Location | null; all: Location[]; onClose: () => void }) {
  const { error, pending, run } = useAction();
  const [f, setF] = useState({ code: item?.code ?? '', name: item?.name ?? '', parent_id: item?.parent_id ?? '', is_active: item?.is_active ?? true });
  return (
    <FADialog title={item ? `ویرایش محل ${item.name}` : 'محل استقرار جدید'} onClose={onClose}>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="grid grid-cols-2 gap-4">
        <FormField label="کد" required><Input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} dir="ltr" autoFocus /></FormField>
        <FormField label="نام" required><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></FormField>
        <FormField label="زیرمجموعه‌ی"><NativeSelect value={f.parent_id} onChange={(v) => setF({ ...f, parent_id: v })}>
          <option value="">—</option>{all.filter((l) => l.id !== item?.id).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</NativeSelect></FormField>
        {item && <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} /> فعال</label>}
      </div>
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>انصراف</Button>
        <Button loading={pending} onClick={() => run(() => saveLocationAction(tenantId, item?.id ?? null, { ...f, parent_id: f.parent_id || null }), onClose)}>ثبت</Button></div>
    </FADialog>
  );
}

function CustodianDialog({ tenantId, item, onClose }: { tenantId: string; item: Custodian | null; onClose: () => void }) {
  const { error, pending, run } = useAction();
  const [f, setF] = useState({ name: item?.name ?? '', title: item?.title ?? '', accounting_detail_id: item?.accounting_detail_id ?? null as string | null, is_active: item?.is_active ?? true });
  const [dname, setDname] = useState('');
  return (
    <FADialog title={item ? `ویرایش ${item.name}` : 'تحویل‌گیرنده‌ی جدید'} onClose={onClose}>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="grid grid-cols-2 gap-4">
        <FormField label="نام" required><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoFocus /></FormField>
        <FormField label="سمت"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></FormField>
        <div className="col-span-2"><FormField label="تفصیلی شخص در حسابداری (اختیاری)">
          <DetailSelect tenantId={tenantId} kind="person" value={f.accounting_detail_id} label={dname} onChange={(id, name) => { setF({ ...f, accounting_detail_id: id }); setDname(name); }} />
        </FormField></div>
        {item && <label className="col-span-2 flex items-center gap-2 text-sm"><input type="checkbox" className="h-4 w-4" checked={f.is_active} onChange={(e) => setF({ ...f, is_active: e.target.checked })} /> فعال</label>}
      </div>
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onClose}>انصراف</Button>
        <Button loading={pending} onClick={() => run(() => saveCustodianAction(tenantId, item?.id ?? null, f), onClose)}>ثبت</Button></div>
    </FADialog>
  );
}
