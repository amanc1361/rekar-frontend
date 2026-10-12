'use client';

// تنظیم بارکد ترازو (کالای وزنی): پیشوند، طول کد کالا (= کد کالا در ریکار)، نوع و طول مقدار؛ با نمونه‌ی زنده‌ی قالب

import { useEffect, useState } from 'react';
import { Scale } from 'lucide-react';
import { Alert, Button, Card, CardContent } from '@/components/ui';
import { saveScaleSettingsAction, scaleSettingsAction, type ScaleSettings } from './actions';

export function ScaleSettingsCard({ tenantId, canEdit }: { tenantId: string; canEdit: boolean }) {
  const [v, setV] = useState<ScaleSettings | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { scaleSettingsAction(tenantId).then((r) => r.status === 'success' && setV(r.data)); }, [tenantId]);
  if (!v) return null;
  const set = <K extends keyof ScaleSettings>(k: K, x: ScaleSettings[K]) => setV({ ...v, [k]: x });
  const p = v.prefixes.split(',')[0]?.trim() || '21';
  const sample = `${p}${'1'.padStart(v.code_length, '0')}${(v.value_kind === 'weight' ? '1250' : '85000').padStart(v.value_length, '0')}`;
  const save = async () => {
    setBusy(true); setMsg(null);
    const r = await saveScaleSettingsAction(tenantId, v);
    setBusy(false);
    setMsg(r.status === 'success' ? { ok: true, text: 'ذخیره شد' } : { ok: false, text: r.message });
    if (r.status === 'success') setV(r.data);
  };
  const inp = 'h-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2 text-sm';
  return (
    <Card><CardContent className="space-y-3 p-4">
      <div className="flex items-center gap-2"><Scale size={18} /><h2 className="font-semibold">بارکد ترازو (کالای وزنی)</h2></div>
      <p className="text-xs text-[var(--text-tertiary)]">برچسب ترازوی فروشگاهی: پیشوند + کد کالا + وزن یا مبلغ + رقم کنترل. کد کالا روی ترازو باید همان «کد کالا» در ریکار باشد؛ وزن به گرم خوانده و به کیلوگرم در فاکتور ثبت می‌شود.</p>
      {msg && <Alert variant={msg.ok ? 'success' : 'danger'}>{msg.text}</Alert>}
      <fieldset disabled={!canEdit} className="space-y-3 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" className="h-4 w-4" checked={v.enabled} onChange={(e) => set('enabled', e.target.checked)} /> بارکد ترازو فعال است</label>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <label className="space-y-1"><span className="text-xs text-[var(--text-secondary)]">پیشوندها</span>
            <input value={v.prefixes} onChange={(e) => set('prefixes', e.target.value)} dir="ltr" aria-label="پیشوندهای بارکد ترازو" className={`${inp} w-full`} /></label>
          <label className="space-y-1"><span className="text-xs text-[var(--text-secondary)]">طول کد کالا</span>
            <input type="number" min={3} max={7} value={v.code_length} onChange={(e) => set('code_length', Number(e.target.value))} aria-label="طول کد کالا" className={`${inp} w-full`} /></label>
          <label className="space-y-1"><span className="text-xs text-[var(--text-secondary)]">مقدار بارکد</span>
            <select value={v.value_kind} onChange={(e) => set('value_kind', e.target.value as ScaleSettings['value_kind'])} aria-label="نوع مقدار بارکد" className={`${inp} w-full`}>
              <option value="weight">وزن (گرم)</option><option value="price">مبلغ (ریال)</option></select></label>
          <label className="space-y-1"><span className="text-xs text-[var(--text-secondary)]">طول مقدار</span>
            <input type="number" min={4} max={6} value={v.value_length} onChange={(e) => set('value_length', Number(e.target.value))} aria-label="طول مقدار" className={`${inp} w-full`} /></label>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">نمونه: <span dir="ltr" className="font-mono">{sample}<span className="text-[var(--text-tertiary)]">X</span></span> — کالای کد ۱، {v.value_kind === 'weight' ? '۱٫۲۵ کیلوگرم' : 'مبلغ ۸۵٬۰۰۰ ریال'} (X = رقم کنترل)</p>
        {canEdit && <Button size="sm" onClick={save} loading={busy}>ذخیره</Button>}
      </fieldset>
    </CardContent></Card>
  );
}
