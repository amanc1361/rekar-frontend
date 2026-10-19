'use client';

// گزارش فروش صندوق: خلاصه، ساعت روز، روند روزانه، صندوقدار، صندوق، پرفروش‌ها

import { useCallback, useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { Alert, Button, Card, CardContent } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { salesReportAction, type Bucket, type SalesReport as Report } from './actions';

const fa = (v: string | number) => Math.round(Number(v || 0)).toLocaleString('fa-IR');
const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const shift = (days: number) => { const d = new Date(); d.setDate(d.getDate() - days); return iso(d); };
const faDate = (s: string) => new Date(`${s}T12:00:00`).toLocaleDateString('fa-IR', { month: 'short', day: 'numeric' });

export function SalesReport({ tenantId, registers }: { tenantId: string; registers: { id: string; name: string }[] }) {
  const [from, setFrom] = useState(iso(new Date()));
  const [to, setTo] = useState(iso(new Date()));
  const [reg, setReg] = useState('');
  const [data, setData] = useState<Report | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async (f = from, t = to, r = reg) => {
    setBusy(true); setError(null);
    const res = await salesReportAction(tenantId, f, t, r || undefined);
    setBusy(false);
    if (res.status === 'error') return setError(res.message);
    setData(res.data);
  }, [tenantId, from, to, reg]);
  useEffect(() => { void load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const quick = (days: number) => { const f = shift(days), t = iso(new Date()); setFrom(f); setTo(t); void load(f, t, reg); };
  const s = data?.summary;
  return (
    <div className="space-y-4">
      <Card><CardContent className="flex flex-wrap items-end gap-3 p-4 print:hidden">
        <label className="space-y-1 text-sm"><span className="text-xs text-[var(--text-secondary)]">از تاریخ</span><JalaliDateInput value={from} onChange={setFrom} /></label>
        <label className="space-y-1 text-sm"><span className="text-xs text-[var(--text-secondary)]">تا تاریخ</span><JalaliDateInput value={to} onChange={setTo} /></label>
        <label className="space-y-1 text-sm"><span className="text-xs text-[var(--text-secondary)]">صندوق</span>
          <select value={reg} onChange={(e) => setReg(e.target.value)} aria-label="صندوق" className="h-10 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-2">
            <option value="">همه‌ی صندوق‌ها</option>{registers.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
        <Button onClick={() => load()} loading={busy}>نمایش گزارش</Button>
        <div className="flex gap-1">
          {([['امروز', 0], ['۷ روز اخیر', 6], ['۳۰ روز اخیر', 29]] as const).map(([l, d]) => (
            <Button key={l} size="sm" variant="ghost" onClick={() => quick(d)}>{l}</Button>
          ))}
        </div>
        <Button className="ms-auto" size="sm" variant="outline" iconStart={<Printer size={14} />} onClick={() => window.print()}>چاپ</Button>
      </CardContent></Card>
      {error && <Alert variant="danger">{error}</Alert>}
      {s && data && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <Stat label="جمع فروش" value={fa(s.total)} hint={`${fa(s.count)} فاکتور`} strong />
            <Stat label="خالص فروش (پس از برگشت)" value={fa(s.net)} />
            <Stat label="میانگین هر فاکتور" value={fa(s.avg_ticket)} />
            <Stat label="برگشت از فروش" value={fa(s.returns_total)} hint={`${fa(s.returns_count)} برگشت — استرداد نقدی ${fa(s.refunds)}`} />
            <Stat label="نقد" value={fa(s.cash)} />
            <Stat label="کارت" value={fa(s.card)} />
            <Stat label="نسیه" value={fa(s.credit)} />
          </div>
          <Card><CardContent className="p-4">
            <h2 className="mb-3 text-sm font-semibold">فروش در ساعت‌های روز</h2>
            <Hours buckets={data.by_hour} />
          </CardContent></Card>
          {data.by_day.length > 1 && (
            <Card><CardContent className="p-4">
              <h2 className="mb-3 text-sm font-semibold">روند روزانه</h2>
              <Bars rows={data.by_day.map((b) => ({ label: faDate(b.key), count: b.count, total: Number(b.total) }))} />
            </CardContent></Card>
          )}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <Table title="به تفکیک صندوقدار" rows={data.by_cashier} />
            <Table title="به تفکیک صندوق" rows={data.by_register} />
          </div>
          <Card><CardContent className="p-4">
            <h2 className="mb-3 text-sm font-semibold">پرفروش‌ترین کالاها</h2>
            {data.top_items.length === 0 ? <p className="text-sm text-[var(--text-tertiary)]">فروشی در این بازه نیست</p> : (
              <table className="w-full text-sm">
                <thead><tr className="text-[var(--text-secondary)]"><th className="p-2 text-start">#</th><th className="p-2 text-start">کالا</th><th className="p-2 text-start">مقدار</th><th className="p-2 text-end">مبلغ</th></tr></thead>
                <tbody>{data.top_items.map((it, i) => (
                  <tr key={it.variant_id} className="border-t border-[var(--border-secondary)]">
                    <td className="p-2">{fa(i + 1)}</td><td className="p-2">{it.name} <span className="text-xs text-[var(--text-tertiary)]">{it.code}</span></td>
                    <td className="p-2">{Number(it.quantity).toLocaleString('fa-IR')} {it.unit}</td><td className="p-2 text-end tabular-nums">{fa(it.amount)}</td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </CardContent></Card>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, hint, strong }: { label: string; value: string; hint?: string; strong?: boolean }) {
  return (
    <Card><CardContent className="p-4">
      <div className="text-xs text-[var(--text-secondary)]">{label}</div>
      <div className={`mt-1 tabular-nums ${strong ? 'text-2xl font-black' : 'text-xl font-bold'}`}>{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-[var(--text-tertiary)]">{hint}</div>}
    </CardContent></Card>
  );
}

/** ۲۴ ستون ساعت؛ ساعت‌های شلوغ پررنگ */
function Hours({ buckets }: { buckets: Bucket[] }) {
  const by = new Map(buckets.map((b) => [Number(b.key), b]));
  const max = Math.max(1, ...buckets.map((b) => Number(b.total)));
  return (
    <div className="flex h-40 gap-1" role="img" aria-label="نمودار فروش ساعتی">
      {Array.from({ length: 24 }, (_, h) => {
        const b = by.get(h);
        const pct = b ? Math.max(4, (Number(b.total) / max) * 100) : 0;
        return (
          <div key={h} className="flex flex-1 flex-col items-center gap-1" title={b ? `ساعت ${h}: ${fa(b.count)} فاکتور — ${fa(b.total)}` : `ساعت ${h}`}>
            <div className="flex w-full flex-1 items-end"><div className="w-full rounded-t bg-[var(--color-brand-500,#3b82f6)]" style={{ height: `${pct}%`, opacity: b ? 0.35 + 0.65 * (Number(b.total) / max) : 0 }} /></div>
            <span className="text-[10px] text-[var(--text-tertiary)]">{h.toLocaleString('fa-IR')}</span>
          </div>
        );
      })}
    </div>
  );
}

function Bars({ rows }: { rows: { label: string; count: number; total: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <div className="space-y-1.5">
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2 text-xs">
          <span className="w-16 shrink-0 text-[var(--text-secondary)]">{r.label}</span>
          <div className="h-4 flex-1 rounded bg-[var(--bg-secondary)]"><div className="h-4 rounded bg-[var(--color-brand-500,#3b82f6)]" style={{ width: `${(r.total / max) * 100}%` }} /></div>
          <span className="w-28 shrink-0 text-end tabular-nums">{fa(r.total)}</span>
        </div>
      ))}
    </div>
  );
}

function Table({ title, rows }: { title: string; rows: Bucket[] }) {
  return (
    <Card><CardContent className="p-4">
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      {rows.length === 0 ? <p className="text-sm text-[var(--text-tertiary)]">—</p> : (
        <table className="w-full text-sm"><tbody>{rows.map((b) => (
          <tr key={b.key} className="border-t border-[var(--border-secondary)] first:border-0">
            <td className="p-2">{b.label}</td><td className="p-2 text-[var(--text-secondary)]">{fa(b.count)} فاکتور</td><td className="p-2 text-end tabular-nums">{fa(b.total)}</td>
          </tr>
        ))}</tbody></table>
      )}
    </CardContent></Card>
  );
}
