'use client';

// صندوق فروش: انتخاب صندوق ← باز کردن شیفت ← فروش ← بستن شیفت (شمارش نقد، گزارش Z)

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Printer, Store } from 'lucide-react';
import { Alert, Button, Card, CardContent } from '@/components/ui';
import { AmountInput } from '@/features/treasury/core/ui';
import type { PrintCompany } from '@/features/store/print/DocumentPrintSheets';
import { closeShiftAction, openShiftAction, shiftReportAction } from './actions';
import { PosTerminal } from './PosTerminal';
import { printZReport } from './zprint';
import type { Register, ShiftReport } from './types';

const fa = (v: string | number | null | undefined) => Number(v || 0).toLocaleString('fa-IR');
const KEY = 'rekar.pos.register';

export function PosApp({ tenantId, registers, company, userName, canManage, registersHref, storageKey = KEY }: {
  tenantId: string; registers: Register[]; company: PrintCompany | null; userName: string; canManage: boolean; registersHref?: string; storageKey?: string;
}) {
  const router = useRouter();
  const active = registers.filter((r) => r.is_active);
  const [regId, setRegId] = useState<string | null>(null);
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(storageKey); } catch { /* */ }
    setRegId(active.find((r) => r.id === saved)?.id ?? (active.length === 1 ? active[0].id : null));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (id: string | null) => { setRegId(id); try { if (id) localStorage.setItem(storageKey, id); else localStorage.removeItem(storageKey); } catch { /* */ } };
  const reg = active.find((r) => r.id === regId) ?? null;
  const [closing, setClosing] = useState(false);
  const [closed, setClosed] = useState<ShiftReport | null>(null);

  if (active.length === 0) {
    return (
      <Card><CardContent className="flex flex-col items-center gap-3 p-10 text-center">
        <Store size={32} className="text-[var(--text-tertiary)]" />
        <p>هنوز صندوقی تعریف نشده است.</p>
        {canManage ? <Link href={registersHref ?? `/tenants/${tenantId}/storefront/registers`}><Button>تعریف صندوق</Button></Link>
          : <p className="text-sm text-[var(--text-tertiary)]">از مدیر بخواهید صندوق را تعریف کند.</p>}
      </CardContent></Card>
    );
  }
  if (closed) {
    return (
      <Card className="mx-auto max-w-md"><CardContent className="space-y-3 p-6">
        <h2 className="text-lg font-bold">شیفت بسته شد — {closed.register_name}</h2>
        <ZSummary r={closed} />
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => printZReport(closed, company?.legal_name || company?.name || '')} iconStart={<Printer size={15} />}>چاپ گزارش Z</Button>
          <Button onClick={() => { setClosed(null); router.refresh(); }}>شیفت جدید</Button>
        </div>
      </CardContent></Card>
    );
  }
  if (!reg) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {active.map((r) => (
          <button key={r.id} type="button" onClick={() => choose(r.id)} className="rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-5 text-start hover:shadow-md">
            <div className="text-lg font-bold">{r.name}</div>
            <div className="mt-1 text-sm text-[var(--text-secondary)]">{r.open_shift ? 'شیفت باز' : 'بدون شیفت باز'}</div>
          </button>
        ))}
      </div>
    );
  }
  if (!reg.open_shift) return <OpenShift tenantId={tenantId} reg={reg} onOpened={() => router.refresh()} onBack={active.length > 1 ? () => choose(null) : undefined} />;
  return (
    <>
      <PosTerminal tenantId={tenantId} register={reg} shift={reg.open_shift} company={company} userName={userName} onCloseShift={() => setClosing(true)} />
      {closing && <CloseShift tenantId={tenantId} shiftId={reg.open_shift.id} onCancel={() => setClosing(false)} onClosed={(r) => { setClosing(false); setClosed(r); }} />}
    </>
  );
}

function OpenShift({ tenantId, reg, onOpened, onBack }: { tenantId: string; reg: Register; onOpened: () => void; onBack?: () => void }) {
  const [float, setFloat] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const open = async () => {
    setBusy(true); setErr(null);
    const r = await openShiftAction(tenantId, reg.id, float || '0');
    setBusy(false);
    if (r.status === 'error') return setErr(r.message);
    onOpened();
  };
  return (
    <Card className="mx-auto max-w-md"><CardContent className="space-y-4 p-6">
      <h2 className="text-lg font-bold">باز کردن شیفت — {reg.name}</h2>
      <label className="block space-y-1 text-sm"><span>موجودی نقد اول شیفت (پول خرد داخل کشو)</span>
        <AmountInput value={float} onChange={setFloat} placeholder="۰" aria-label="موجودی اول شیفت" /></label>
      {err && <Alert variant="danger">{err}</Alert>}
      <div className="flex gap-2">
        <Button className="flex-1" onClick={open} loading={busy}>شروع فروش</Button>
        {onBack && <Button variant="ghost" onClick={onBack}>صندوق دیگر</Button>}
      </div>
    </CardContent></Card>
  );
}

function CloseShift({ tenantId, shiftId, onCancel, onClosed }: { tenantId: string; shiftId: string; onCancel: () => void; onClosed: (r: ShiftReport) => void }) {
  const [r, setR] = useState<ShiftReport | null>(null);
  const [counted, setCounted] = useState('');
  const [note, setNote] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { shiftReportAction(tenantId, shiftId).then((x) => (x.status === 'success' ? setR(x.data) : setErr(x.message))); }, [tenantId, shiftId]);
  const diff = r && counted !== '' ? Number(counted) - Number(r.expected_cash) : null;
  const close = async () => {
    setBusy(true); setErr(null);
    const x = await closeShiftAction(tenantId, shiftId, counted || '0', note);
    setBusy(false);
    if (x.status === 'error') return setErr(x.message);
    onClosed(x.data);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/40 p-4 pt-16" role="dialog" aria-modal="true" aria-label="بستن شیفت">
      <div className="w-full max-w-md space-y-4 rounded-xl bg-[var(--bg-primary)] p-5 shadow-xl">
        <h2 className="font-semibold">بستن شیفت</h2>
        {r ? <ZSummary r={r} /> : <p className="text-sm">…</p>}
        <label className="block space-y-1 text-sm"><span>نقد شمارش‌شده‌ی داخل کشو</span><AmountInput value={counted} onChange={setCounted} aria-label="نقد شمارش‌شده" /></label>
        {diff !== null && <p className={`text-sm font-semibold ${diff < 0 ? 'text-[var(--danger)]' : diff > 0 ? 'text-[var(--warning)]' : 'text-[var(--success)]'}`}>
          {diff < 0 ? `کسری ${fa(-diff)}` : diff > 0 ? `اضافه ${fa(diff)}` : 'تطابق کامل'}</p>}
        <label className="block space-y-1 text-sm"><span>توضیح (اختیاری)</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-transparent px-2" /></label>
        {err && <Alert variant="danger">{err}</Alert>}
        <div className="flex gap-2"><Button className="flex-1" onClick={close} loading={busy} disabled={counted === ''}>بستن شیفت</Button><Button variant="ghost" onClick={onCancel}>انصراف</Button></div>
      </div>
    </div>
  );
}

export function ZSummary({ r }: { r: ShiftReport }) {
  const row = (k: string, v: string | number | null) => <div className="flex justify-between"><span className="text-[var(--text-secondary)]">{k}</span><b className="tabular-nums">{fa(v)}</b></div>;
  return (
    <div className="space-y-1 rounded-lg border border-[var(--border-secondary)] p-3 text-sm">
      {row('تعداد فروش', r.sales_count)}{row('جمع فروش', r.total)}
      <div className="my-1 border-t border-dashed border-[var(--border-primary)]" />
      {row('نقد', r.cash)}{row('کارت', r.card)}{row('نسیه', r.credit)}
      <div className="my-1 border-t border-dashed border-[var(--border-primary)]" />
      {row('موجودی اول شیفت', r.shift.opening_float)}{Number(r.refunds) > 0 && row(`استرداد برگشت‌ها (${Number(r.returns_count).toLocaleString('fa-IR')})`, r.refunds)}
      {Number(r.cash_movements_in) > 0 && row('دریافت نقد مرتبط با شیفت', r.cash_movements_in!)}
      {Number(r.cash_movements_out) > 0 && row('پرداخت نقد مرتبط با شیفت', r.cash_movements_out!)}
      {row('نقد مورد انتظار در کشو', r.expected_cash)}
      {r.shift.counted_cash !== null && row('نقد شمارش‌شده', r.shift.counted_cash)}
      {r.difference !== null && <div className="flex justify-between"><span>{Number(r.difference) < 0 ? 'کسری' : Number(r.difference) > 0 ? 'اضافه' : 'تطابق'}</span>
        <b className={Number(r.difference) < 0 ? 'text-[var(--danger)]' : ''}>{fa(Math.abs(Number(r.difference)))}</b></div>}
    </div>
  );
}
