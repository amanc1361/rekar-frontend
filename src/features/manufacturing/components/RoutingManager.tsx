'use client';
import type { QualityTemplate } from '../types/quality';
import { qualityTemplatesAction } from '../actions';

import { useCallback, useEffect, useState, useTransition } from 'react';
import { Alert, Badge, Button, Card, CardContent, FormField, Input } from '@/components/ui';
import { ProductPicker } from '@/features/inventory/components/ProductPicker';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';
import type { Product } from '@/types/api';
import type { ProductionResource, ProductionRouting, RoutingStep, WorkCenter } from '../types/routing';
import { listRoutingsAction, productionResourcesAction, publishRoutingAction, reviseRoutingAction, saveRoutingAction } from '../actions';
import { ProductionResourcesPanel } from './ProductionResourcesPanel';
import { formatNumber, toFa } from '@/lib/utils';

const selectStyle = 'w-full h-10 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';
const newStep = (): RoutingStep => ({ key: crypto.randomUUID().slice(0, 8), name: '', depends_on: [], standard_minutes: '0', consumption_scope: 'operation' });
export function RoutingManager({ tenantId }: { tenantId: string }) {
  const { can } = usePermissions();
  const [quality, setQuality] = useState<QualityTemplate[]>([]);
  const [qualityPage, setQualityPage] = useState(1);
  const [moreQuality, setMoreQuality] = useState(false);
  const [routes, setRoutes] = useState<ProductionRouting[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [centers, setCenters] = useState<WorkCenter[]>([]);
  const [resources, setResources] = useState<ProductionResource[]>([]);
  const [editor, setEditor] = useState<ProductionRouting | null>(null);
  const [editing, setEditing] = useState(false);
  const [product, setProduct] = useState<Product | null>(null);
  const [revision, setRevision] = useState<ProductionRouting | null>(null);
  const [version, setVersion] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [pending, transition] = useTransition();
  const load = useCallback(async () => {
    if (can('prd:routing:read')) {
      const r = await listRoutingsAction(tenantId, undefined, page);
      if (r.status === 'success') { setRoutes(r.data.data); setTotal(r.data.total); } else setError(r.message);
    }
  }, [tenantId, page, can]);
  const loadResources = useCallback(async () => {
    if (!can('prd:workcenter:read')) return;
    const r = await productionResourcesAction(tenantId);
    if (r.status === 'success') { setCenters(r.data.work_centers); setResources(r.data.resources); }
    else setError(r.message);
  }, [tenantId, can]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { void loadResources(); }, [loadResources]);
  useEffect(() => {
    if (!can('prd:quality:read')) return;
    let active = true;
    qualityTemplatesAction(tenantId, qualityPage).then(r => { if (!active) return; if (r.status === 'success') { setQuality(old => qualityPage === 1 ? r.data.data : [...old.filter(t => !r.data.data.some(n => n.id === t.id)), ...r.data.data]); setMoreQuality(qualityPage * 50 < r.data.total); } else setError(r.message); });
    return () => { active = false; };
  }, [tenantId, can, qualityPage]);
  function create() {
    setProduct(null); setEditing(false); setError(null);
    setEditor({ id: crypto.randomUUID(), product_id: '', code: '', name: '', version: '1', steps: [newStep()], is_active: true });
  }
  function patchStep(index: number, patch: Partial<RoutingStep>) {
    setEditor((old) => old && ({ ...old, steps: old.steps.map((s, i) => i === index ? { ...s, ...patch } : s) }));
  }
  function save() {
    if (!editor) return;
    if ((!editing && !product) || !editor.code.trim() || !editor.name.trim() || editor.steps.some((s) => !s.name.trim())) { setError('محصول، کد، نام مسیر و نام همه مراحل را وارد کنید'); return; }
    setError(null);
    transition(async () => {
      const r = await saveRoutingAction(tenantId, { ...editor, product_id: editing ? editor.product_id : product!.id }, editing);
      if (r.status === 'error') setError(r.message); else { setEditor(null); await load(); }
    });
  }
  function publish(route: ProductionRouting) {
    transition(async () => { const r = await publishRoutingAction(tenantId, route.id); if (r.status === 'error') setError(r.message); else await load(); });
  }
  function revise() {
    if (!revision || !version.trim()) return;
    transition(async () => {
      const r = await reviseRoutingAction(tenantId, revision.id, version.trim());
      if (r.status === 'error') setError(r.message);
      else { setRevision(null); setVersion(''); setEditing(true); setEditor(r.data); await load(); }
    });
  }
  return <div className="space-y-5">
    {error && <Alert variant="danger">{error}</Alert>}
    <div className="flex justify-between items-center gap-3 flex-wrap">
      <p className="text-sm text-[var(--text-tertiary)]">مسیر برای تولید ساده اختیاری است. مراحل بدون پیش‌نیاز می‌توانند هم‌زمان اجرا شوند.</p>
      {can('prd:routing:create') && <Button onClick={create}>مسیر جدید</Button>}
    </div>
    {editor && <Card><CardContent className="p-4 space-y-4">
      <h2 className="font-semibold">{editing ? 'ویرایش نسخه پیش‌نویس' : 'مسیر تولید جدید'}</h2>
      {!editing ? <FormField label="محصول" required><ProductPicker tenantId={tenantId} value={product} onChange={setProduct} /></FormField> : <p className="text-sm">{editor.product_name || editor.name} · نسخه {toFa(editor.version)}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <FormField label="کد مسیر" required><Input value={editor.code} disabled={editing} onChange={(e) => setEditor({ ...editor, code: e.target.value })} /></FormField>
        <FormField label="نام مسیر" required><Input value={editor.name} onChange={(e) => setEditor({ ...editor, name: e.target.value })} /></FormField>
        <FormField label="نسخه" required><Input value={editor.version} disabled={editing} onChange={(e) => setEditor({ ...editor, version: e.target.value })} /></FormField>
      </div>
      <div className="flex gap-2 flex-wrap">
        <Button size="sm" variant="outline" onClick={() => setEditor({ ...editor, steps: editor.steps.map((s, i) => ({ ...s, depends_on: i ? [editor.steps[i - 1].key] : [] })) })}>ترتیب پشت سر هم</Button>
        <Button size="sm" variant="ghost" onClick={() => setEditor({ ...editor, steps: editor.steps.map((s) => ({ ...s, depends_on: [] })) })}>مراحل مستقل</Button>
      </div>
      {editor.steps.map((step, index) => <div key={step.key} className="rounded-lg border border-[var(--border-secondary)] p-3 space-y-3">
        <div className="flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">مرحله {toFa(index + 1)}</h3><Button size="sm" variant="ghost" disabled={editor.steps.length === 1} onClick={() => setEditor({ ...editor, steps: editor.steps.filter((s) => s.key !== step.key).map((s) => ({ ...s, depends_on: s.depends_on.filter((dep) => dep !== step.key) })) })}>حذف مرحله</Button></div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField label="نام مرحله" required><Input aria-label={`نام مرحله ${index + 1}`} value={step.name} onChange={(e) => patchStep(index, { name: e.target.value })} /></FormField>
          <FormField label="زمان استاندارد هر واحد (دقیقه)"><Input type="number" min="0" step="0.0001" value={step.standard_minutes} onChange={(e) => patchStep(index, { standard_minutes: e.target.value })} /></FormField>
          {can('prd:workcenter:read') && <>
            <FormField label="مرکز کاری (اختیاری)"><select className={selectStyle} value={step.work_center_id || ''} onChange={(e) => patchStep(index, { work_center_id: e.target.value || null, resource_id: null })}><option value="">بدون مرکز کاری</option>{centers.filter((c) => c.is_active).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FormField>
            <FormField label="ماشین یا منبع (اختیاری)"><select className={selectStyle} value={step.resource_id || ''} onChange={(e) => patchStep(index, { resource_id: e.target.value || null })}><option value="">بدون منبع</option>{resources.filter((r) => r.is_active && (!step.work_center_id || !r.work_center_id || r.work_center_id === step.work_center_id)).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></FormField>
          </>}
          {can('prd:quality:read') && <FormField label="بازرسی الزامی پیش از تکمیل (اختیاری)"><select className={selectStyle} value={step.quality_template_id || ''} onChange={e => patchStep(index, { quality_template_id: e.target.value || null })}><option value="">بدون بازرسی اجباری</option>{quality.map(q => <option key={q.id} value={q.id}>{q.name} · نسخه {q.version}</option>)}{step.quality_template && !quality.some(q => q.id === step.quality_template_id) && <option value={step.quality_template_id || ''}>{step.quality_template.name} · نسخه {step.quality_template.version}</option>}</select>{moreQuality && <Button variant="ghost" onClick={() => setQualityPage(qualityPage + 1)}>چک‌لیست‌های بیشتر</Button>}</FormField>}
          <FormField label="انتساب مصرف مواد"><select className={selectStyle} value={step.consumption_scope} onChange={(e) => patchStep(index, { consumption_scope: e.target.value as RoutingStep['consumption_scope'] })}><option value="operation">روی همین عملیات</option><option value="order">در سطح کل دستور</option></select></FormField>
        </div>
        <fieldset><legend className="text-xs text-[var(--text-tertiary)] mb-2">پیش‌نیازها — این مرحله پس از تکمیل گزینه‌های انتخابی شروع می‌شود</legend><div className="flex flex-wrap gap-3">{editor.steps.filter((s) => s.key !== step.key).map((s) => <label key={s.key} className="flex items-center gap-1 text-sm"><input type="checkbox" checked={step.depends_on.includes(s.key)} onChange={(e) => patchStep(index, { depends_on: e.target.checked ? [...step.depends_on, s.key] : step.depends_on.filter((d) => d !== s.key) })} />{s.name || 'مرحله بی‌نام'}</label>)}</div></fieldset>
      </div>)}
      <div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => setEditor({ ...editor, steps: [...editor.steps, newStep()] })}>افزودن مرحله</Button><Button size="sm" loading={pending} onClick={save}>ذخیره مسیر</Button><Button size="sm" variant="ghost" onClick={() => setEditor(null)}>انصراف</Button></div>
    </CardContent></Card>}
    {revision && <Card><CardContent className="p-4 flex flex-wrap items-end gap-3"><FormField label={`نسخه جدید ${revision.name}`}><Input value={version} onChange={(e) => setVersion(e.target.value)} /></FormField><Button size="sm" loading={pending} onClick={revise}>ساخت نسخه</Button><Button size="sm" variant="ghost" onClick={() => setRevision(null)}>انصراف</Button></CardContent></Card>}
    {can('prd:routing:read') && <div className="space-y-3">{routes.map((r) => <Card key={r.id}><CardContent className="p-4 space-y-3">
      <div className="flex items-start justify-between gap-3 flex-wrap"><div><h2 className="font-semibold">{r.name} <span className="text-sm font-normal text-[var(--text-tertiary)]">{r.code} · نسخه {toFa(r.version)}</span></h2><p className="text-xs mt-1 text-[var(--text-tertiary)]">{r.product_name} · {toFa(r.steps.length)} مرحله</p></div><Badge variant={r.published_at ? 'success' : 'default'}>{r.published_at ? 'منتشرشده' : 'پیش‌نویس'}</Badge></div>
      <ol className="flex flex-wrap gap-2 text-xs">{r.steps.map((s) => <li key={s.key} className="rounded-md bg-[var(--bg-secondary)] px-3 py-2">{s.name} {Number(s.standard_minutes) > 0 && `· ${formatNumber(s.standard_minutes)} دقیقه`}</li>)}</ol>
      <div className="flex gap-2 flex-wrap">{!r.published_at && can('prd:routing:update') && <Button size="sm" variant="outline" onClick={() => { setEditing(true); setEditor(structuredClone(r)); setError(null); }}>ویرایش</Button>}{!r.published_at && can('prd:routing:publish') && <Button size="sm" loading={pending} onClick={() => publish(r)}>انتشار نسخه</Button>}{r.published_at && can('prd:routing:create') && <Button size="sm" variant="outline" onClick={() => { setRevision(r); setVersion(''); }}>نسخه جدید</Button>}</div>
    </CardContent></Card>)}{routes.length === 0 && <p className="text-sm text-[var(--text-tertiary)] py-5">مسیری ثبت نشده است.</p>}<div className="flex gap-3 items-center"><Button size="sm" variant="ghost" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>قبلی</Button><span className="text-sm">صفحه {toFa(page)}</span><Button size="sm" variant="ghost" disabled={page * 50 >= total} onClick={() => setPage((p) => p + 1)}>بعدی</Button></div></div>}
    {can('prd:workcenter:read') && <details className="rounded-xl border border-[var(--border-primary)] p-4"><summary className="cursor-pointer font-semibold">مراکز کاری، خطوط و منابع</summary><ProductionResourcesPanel tenantId={tenantId} centers={centers} resources={resources} onChanged={loadResources} /></details>}
  </div>;
}
