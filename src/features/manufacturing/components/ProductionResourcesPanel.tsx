'use client';
import { useEffect, useState, useTransition } from 'react';
import { Alert, Button, FormField, Input } from '@/components/ui';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';
import { listCostCentersAction } from '@/features/accounting/actions/cost_center_project';
import { saveProductionResourceAction, saveWorkCenterAction } from '../actions';
import type { ProductionResource, WorkCenter } from '../types/routing';
import { formatNumber } from '@/lib/utils';

const selectStyle = 'w-full h-10 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';
export function ProductionResourcesPanel({ tenantId, centers, resources, onChanged }: { tenantId: string; centers: WorkCenter[]; resources: ProductionResource[]; onChanged: () => void | Promise<void> }) {
  const { can } = usePermissions();
  const [center, setCenter] = useState<WorkCenter | null>(null);
  const [resource, setResource] = useState<ProductionResource | null>(null);
  const [costCenters, setCostCenters] = useState<{ id: string; name: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [pending, transition] = useTransition();
  useEffect(() => {
    if (!can('prd:workcenter:update')) return;
    listCostCentersAction(tenantId, 'production').then((r) => { if (r.status === 'success') setCostCenters(r.data.filter((c) => c.is_active)); });
  }, [tenantId, can]);
  function save() {
    if (!center && !resource) return;
    setError(null);
    transition(async () => {
      const r = center ? await saveWorkCenterAction(tenantId, center) : await saveProductionResourceAction(tenantId, resource!);
      if (r.status === 'error') setError(r.message); else { setCenter(null); setResource(null); await onChanged(); }
    });
  }
  return <div className="space-y-4 mt-4">
    {error && <Alert variant="danger">{error}</Alert>}
    {can('prd:workcenter:update') && <div className="flex gap-2 flex-wrap"><Button size="sm" variant="outline" onClick={() => { setResource(null); setCenter({ id: crypto.randomUUID(), code: '', name: '', cost_center_id: null, daily_minutes: '480', is_active: true }); }}>مرکز کاری جدید</Button><Button size="sm" variant="outline" onClick={() => { setCenter(null); setResource({ id: crypto.randomUUID(), code: '', name: '', work_center_id: null, resource_type: 'machine', is_active: true }); }}>منبع جدید</Button></div>}
    {(center || resource) && <div className="rounded-lg bg-[var(--bg-secondary)] p-3 space-y-3">
      <h3 className="text-sm font-semibold">{center ? 'مرکز کاری' : 'منبع عملیاتی'}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FormField label="کد" required><Input value={(center || resource)!.code} onChange={(e) => center ? setCenter({ ...center, code: e.target.value }) : setResource({ ...resource!, code: e.target.value })} /></FormField>
        <FormField label="نام" required><Input value={(center || resource)!.name} onChange={(e) => center ? setCenter({ ...center, name: e.target.value }) : setResource({ ...resource!, name: e.target.value })} /></FormField>
        {center && <><FormField label="ظرفیت روزانه (دقیقه)"><Input type="number" min="0" value={center.daily_minutes} onChange={(e) => setCenter({ ...center, daily_minutes: e.target.value })} /></FormField><FormField label="مرکز هزینه موجود (اختیاری)"><select className={selectStyle} value={center.cost_center_id || ''} onChange={(e) => setCenter({ ...center, cost_center_id: e.target.value || null })}><option value="">بدون انتساب</option>{costCenters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FormField></>}
        {resource && <><FormField label="نوع"><select className={selectStyle} value={resource.resource_type} onChange={(e) => setResource({ ...resource, resource_type: e.target.value as ProductionResource['resource_type'] })}><option value="machine">ماشین</option><option value="equipment">تجهیزات</option><option value="line">خط تولید</option><option value="team">گروه کاری عملیاتی</option></select></FormField><FormField label="مرکز کاری (اختیاری)"><select className={selectStyle} value={resource.work_center_id || ''} onChange={(e) => setResource({ ...resource, work_center_id: e.target.value || null })}><option value="">بدون مرکز</option>{centers.filter((c) => c.is_active).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></FormField></>}
      </div>
      <label className="flex gap-2 items-center text-sm"><input type="checkbox" checked={(center || resource)!.is_active} onChange={(e) => center ? setCenter({ ...center, is_active: e.target.checked }) : setResource({ ...resource!, is_active: e.target.checked })} />فعال</label>
      <div className="flex gap-2"><Button size="sm" onClick={save} loading={pending}>ذخیره</Button><Button size="sm" variant="ghost" onClick={() => { setCenter(null); setResource(null); }}>انصراف</Button></div>
    </div>}
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      <div><h3 className="text-sm font-semibold mb-2">مراکز کاری</h3>{centers.map((c) => <div key={c.id} className="flex gap-2 items-center justify-between border-b border-[var(--border-secondary)] py-2"><div className="text-sm">{c.name}<span className="block text-xs text-[var(--text-tertiary)]">{c.code} · ظرفیت {formatNumber(c.daily_minutes)} دقیقه · {c.is_active ? 'فعال' : 'غیرفعال'}</span></div>{can('prd:workcenter:update') && <Button size="sm" variant="ghost" onClick={() => { setResource(null); setCenter(c); }}>ویرایش</Button>}</div>)}</div>
      <div><h3 className="text-sm font-semibold mb-2">منابع</h3>{resources.map((r) => <div key={r.id} className="flex gap-2 items-center justify-between border-b border-[var(--border-secondary)] py-2"><div className="text-sm">{r.name}<span className="block text-xs text-[var(--text-tertiary)]">{r.code} · {r.is_active ? 'فعال' : 'غیرفعال'}</span></div>{can('prd:workcenter:update') && <Button size="sm" variant="ghost" onClick={() => { setCenter(null); setResource(r); }}>ویرایش</Button>}</div>)}</div>
    </div>
  </div>;
}
