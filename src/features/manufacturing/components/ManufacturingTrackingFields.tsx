'use client';
import { useEffect, useState } from 'react';
import { Alert, FormField, Input } from '@/components/ui';
import { trackingInfoAction } from '../actions';
import type { TrackingInfo } from '../api/routing';
import { formatNumber } from '@/lib/utils';
export type TrackingValues = { batch_id?: string | null; batch_number?: string; serials?: string[]; production_date?: string | null; expiration_date?: string | null };
export function ManufacturingTrackingFields({ tenantId, variantId, warehouseId, receipt, value, onChange }: { tenantId: string; variantId?: string; warehouseId?: string; receipt: boolean; value: TrackingValues; onChange: (patch: TrackingValues) => void }) {
  const [meta, setMeta] = useState<TrackingInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!variantId) return;
    let active = true;
    trackingInfoAction(tenantId, variantId, receipt ? undefined : warehouseId).then((r) => {
      if (!active) return;
      if (r.status === 'success') { setMeta(r.data); setError(null); } else setError(r.message);
    });
    return () => { active = false; };
  }, [tenantId, variantId, warehouseId, receipt]);
  if (!variantId) return null;
  return <div className="space-y-2">
    {error && <Alert variant="danger">{error}</Alert>}
    {meta?.tracking_type === 'batch' && (receipt ? <FormField label="شماره بچ محصول" required><Input value={value.batch_number || ''} onChange={(e) => onChange({ batch_number: e.target.value })} /></FormField> : <FormField label="بچ مصرف مواد" required><select aria-label="بچ مصرف مواد" className="w-full h-9 border border-[var(--border-primary)] bg-[var(--bg-primary)] rounded-md px-2 text-sm" value={value.batch_id || ''} onChange={(e) => onChange({ batch_id: e.target.value || null })}><option value="">انتخاب بچ</option>{meta.batches.map((b) => <option key={b.id} value={b.id}>{b.batch_number} · موجودی {formatNumber(b.quantity)}</option>)}</select></FormField>)}
    {meta?.tracking_type === 'serial' && <FormField label={receipt ? 'سریال محصولات (هر خط یک سریال)' : 'سریال مواد مصرفی (هر خط یک سریال)'} required><textarea aria-label="سریال‌ها" className="w-full min-h-24 border border-[var(--border-primary)] bg-[var(--bg-primary)] rounded-md p-2 text-sm" dir="ltr" value={(value.serials || []).join('\n')} onChange={(e) => onChange({ serials: e.target.value.split('\n') })} /><p className="text-xs text-[var(--text-tertiary)]">تعداد سریال‌های معتبر باید با مقدار در واحد اصلی کالا برابر باشد.</p></FormField>}
    {receipt && meta?.tracking_type === 'batch' && <div className="grid grid-cols-1 sm:grid-cols-2 gap-3"><FormField label="تاریخ تولید"><Input type="date" value={value.production_date || ''} onChange={(e) => onChange({ production_date: e.target.value || null })} /></FormField><FormField label="تاریخ انقضا"><Input type="date" value={value.expiration_date || ''} onChange={(e) => onChange({ expiration_date: e.target.value || null })} /></FormField></div>}
  </div>;
}
