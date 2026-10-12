'use client';

// گزارش شیفت‌ها: شیفت‌های هر صندوق، گزارش Z، فروش‌های شیفت (پیوند به فاکتور)، چاپ Z

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Printer } from 'lucide-react';
import { Badge, Button, Card, CardContent } from '@/components/ui';
import { registerShiftsAction, shiftReportAction, shiftSalesAction } from './actions';
import { ZSummary } from './PosApp';
import { printZReport } from './zprint';
import type { Register, Shift, ShiftReport as Z, ShiftSale } from './types';

const fa = (v: string | number | null | undefined) => Number(v || 0).toLocaleString('fa-IR');

export function ShiftsReport({ tenantId, registers, company }: { tenantId: string; registers: Register[]; company: string }) {
  const [regId, setRegId] = useState(registers[0]?.id ?? '');
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [open, setOpen] = useState<{ z: Z; sales: ShiftSale[] } | null>(null);
  useEffect(() => { if (regId) registerShiftsAction(tenantId, regId).then((r) => r.status === 'success' && setShifts(r.data)); setOpen(null); }, [tenantId, regId]);
  const show = async (s: Shift) => {
    const [z, sales] = await Promise.all([shiftReportAction(tenantId, s.id), shiftSalesAction(tenantId, s.id)]);
    if (z.status === 'success') setOpen({ z: z.data, sales: sales.status === 'success' ? sales.data : [] });
  };
  return (
    <div className="space-y-4">
      <select value={regId} onChange={(e) => setRegId(e.target.value)} aria-label="صندوق" className="h-10 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 text-sm">
        {registers.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_380px]">
        <Card><CardContent className="p-0">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-secondary)]"><tr>
              <th className="p-2 text-right">شروع</th><th className="p-2 text-right">پایان</th><th className="p-2 text-left">نقد مورد انتظار</th><th className="p-2 text-left">شمارش‌شده</th><th className="p-2 text-left">اختلاف</th><th className="p-2">وضعیت</th></tr></thead>
            <tbody>
              {shifts.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-[var(--text-tertiary)]">شیفتی ثبت نشده است.</td></tr>}
              {shifts.map((s) => {
                const d = s.counted_cash !== null && s.expected_cash !== null ? Number(s.counted_cash) - Number(s.expected_cash) : null;
                return (
                  <tr key={s.id} onClick={() => show(s)} className="cursor-pointer border-t border-[var(--border-secondary)] hover:bg-[var(--interactive-hover)]">
                    <td className="p-2">{new Date(s.opened_at).toLocaleString('fa-IR')}</td>
                    <td className="p-2">{s.closed_at ? new Date(s.closed_at).toLocaleString('fa-IR') : '—'}</td>
                    <td className="p-2 text-left tabular-nums">{s.expected_cash !== null ? fa(s.expected_cash) : '—'}</td>
                    <td className="p-2 text-left tabular-nums">{s.counted_cash !== null ? fa(s.counted_cash) : '—'}</td>
                    <td className={`p-2 text-left tabular-nums ${d !== null && d < 0 ? 'text-[var(--danger)]' : ''}`}>{d === null ? '—' : d === 0 ? '۰' : `${d < 0 ? 'کسری ' : 'اضافه '}${fa(Math.abs(d))}`}</td>
                    <td className="p-2 text-center">{s.status === 'open' ? <Badge size="sm" variant="success">باز</Badge> : <Badge size="sm">بسته</Badge>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent></Card>
        {open && (
          <Card><CardContent className="space-y-3 p-4">
            <div className="flex items-center justify-between"><b>گزارش Z</b>
              <Button size="sm" variant="outline" onClick={() => printZReport(open.z, company)} iconStart={<Printer size={13} />}>چاپ</Button></div>
            <ZSummary r={open.z} />
            <div className="max-h-72 overflow-auto text-sm">
              {open.sales.map((x) => (
                <div key={x.id} className="flex justify-between border-b border-[var(--border-secondary)] py-1.5">
                  {x.invoice_id ? <Link className="hover:underline" href={`/tenants/${tenantId}/store/invoices/sale/${x.invoice_id}`}>فاکتور {fa(x.invoice_number)}</Link> : <span>نیمه‌کاره</span>}
                  <span className="tabular-nums">{fa(x.total)}</span>
                </div>
              ))}
            </div>
          </CardContent></Card>
        )}
      </div>
    </div>
  );
}
