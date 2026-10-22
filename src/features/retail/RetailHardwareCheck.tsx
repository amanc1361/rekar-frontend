'use client';

import { useEffect, useState } from 'react';
import { Barcode, CheckCircle2, Printer, Scale } from 'lucide-react';
import { Alert, Button, Input } from '@/components/ui';
import type { Register } from '@/features/pos/types';

type Check = 'scanner' | 'printer' | 'scale';
const labels: Record<Check, string> = {
  scanner: 'بارکدخوان با Enter کد را کامل ارسال کرد',
  printer: 'عرض، جهت و برش فیش چاپ‌شده درست بود',
  scale: 'بارکد کالای وزنی با مقدار صحیح در صندوق خوانده شد',
};

function printProbe(register: Register) {
  const frame = document.createElement('iframe');
  frame.style.position = 'fixed'; frame.style.width = '0'; frame.style.height = '0'; frame.style.border = '0';
  document.body.appendChild(frame);
  const doc = frame.contentDocument!;
  const width = register.receipt_paper === 'receipt' ? '80mm' : register.receipt_paper === 'a5' ? '148mm' : '210mm';
  const name = document.createElement('div'); name.textContent = register.name;
  doc.open(); doc.write(`<!doctype html><html dir="rtl"><head><meta charset="utf-8"><title>آزمون چاپ صندوق</title><style>@page{size:${width} auto;margin:5mm}body{font-family:Tahoma,sans-serif;text-align:center;font-size:13px}hr{border:0;border-top:1px dashed #000}.big{font-size:20px;font-weight:bold}</style></head><body><div class="big">آزمون چاپ ریکار</div><p>${name.innerHTML}</p><hr><p>اگر این متن کامل، خوانا و در عرض درست چاپ شد، چاپگر آماده است.</p><p dir="ltr">1234567890</p></body></html>`); doc.close();
  window.setTimeout(() => { frame.contentWindow?.focus(); frame.contentWindow?.print(); window.setTimeout(() => frame.remove(), 500); }, 80);
}

export function RetailHardwareCheck({ tenantId, registers, scaleEnabled }: { tenantId: string; registers: Register[]; scaleEnabled: boolean }) {
  const active = registers.filter((r) => r.is_active);
  const [registerId, setRegisterId] = useState(active[0]?.id ?? '');
  const [barcode, setBarcode] = useState('');
  const [lastScan, setLastScan] = useState('');
  const [checks, setChecks] = useState<Record<Check, boolean>>({ scanner: false, printer: false, scale: false });
  const key = `rekar.retail.hardware.${tenantId}`;
  useEffect(() => { try { const saved = JSON.parse(localStorage.getItem(key) ?? '{}'); setChecks((c) => ({ ...c, ...saved })); } catch { /* داده محلی نامعتبر نادیده گرفته می‌شود */ } }, [key]);
  const mark = (name: Check, value: boolean) => {
    const next = { ...checks, [name]: value }; setChecks(next);
    try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* ذخیره محلی اختیاری است */ }
  };
  const register = active.find((r) => r.id === registerId);
  const completed = Object.values(checks).filter(Boolean).length;
  return <div className="max-w-4xl space-y-5">
    <Alert variant={completed === 3 ? 'success' : 'info'}>{completed === 3 ? 'کنترل تجهیزات این مرورگر کامل شده است.' : `${completed.toLocaleString('fa-IR')} از ۳ کنترل تأیید شده است.`}</Alert>
    <section className="space-y-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-5">
      <div className="flex items-center gap-2"><Barcode size={20} /><h2 className="font-bold">۱. بارکدخوان</h2></div>
      <p className="text-sm text-[var(--text-secondary)]">نشانگر را داخل کادر بگذارید و یک بارکد واقعی را بخوانید. دستگاه باید در پایان Enter بفرستد.</p>
      <Input autoFocus value={barcode} onChange={(e) => setBarcode(e.target.value)} aria-label="آزمون بارکدخوان" placeholder="بارکد را اسکن کنید"
        onKeyDown={(e) => { if (e.key === 'Enter' && barcode.trim()) { e.preventDefault(); setLastScan(barcode.trim()); setBarcode(''); mark('scanner', true); } }} />
      {lastScan && <p className="text-sm text-emerald-700">کد دریافت شد: <b dir="ltr">{lastScan}</b></p>}
    </section>
    <section className="space-y-4 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-5">
      <div className="flex items-center gap-2"><Printer size={20} /><h2 className="font-bold">۲. چاپگر فیش</h2></div>
      {!active.length ? <Alert variant="warning">ابتدا یک صندوق فعال تعریف کنید.</Alert> : <><select value={registerId} onChange={(e) => setRegisterId(e.target.value)} className="h-10 w-full rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] px-3 sm:w-80">{active.map((r) => <option key={r.id} value={r.id}>{r.name} — {r.receipt_paper === 'receipt' ? 'فیش ۸۰ میلی‌متری' : r.receipt_paper.toUpperCase()}</option>)}</select>
        <Button type="button" variant="outline" iconStart={<Printer size={15} />} disabled={!register} onClick={() => register && printProbe(register)}>چاپ برگه آزمایش</Button></>}
    </section>
    <section className="space-y-3 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-5">
      <div className="flex items-center gap-2"><Scale size={20} /><h2 className="font-bold">۳. ترازوی بارکدزن</h2></div>
      <p className="text-sm text-[var(--text-secondary)]">{scaleEnabled ? 'تنظیم بارکد ترازو فعال است. یک برچسب واقعی را در صفحه صندوق بخوانید و مقدار یا وزن را با برچسب تطبیق دهید.' : 'اگر ترازو استفاده می‌کنید، ابتدا تنظیم بارکد ترازو را در صفحه صندوق‌ها فعال کنید. در غیر این صورت این مورد را پس از تصمیم نهایی تأیید کنید.'}</p>
    </section>
    <section className="space-y-3 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] p-5">
      <div className="flex items-center gap-2"><CheckCircle2 size={20} /><h2 className="font-bold">تأیید اپراتور</h2></div>
      {(Object.keys(labels) as Check[]).map((name) => <label key={name} className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1" checked={checks[name]} onChange={(e) => mark(name, e.target.checked)} />{labels[name]}</label>)}
      <p className="text-xs text-[var(--text-tertiary)]">نتیجه برای همین شرکت و همین مرورگر ذخیره می‌شود و اثر مالی یا انباری ندارد.</p>
    </section>
  </div>;
}
