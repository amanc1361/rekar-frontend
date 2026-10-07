'use client';

// عملیات چرخه‌ی عمر روی کارت دارایی — هر عملیات یک پنجره‌ی فرم؛ دکمه‌ها فقط در وضعیت مجاز

import { useState, useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { Alert, Button, FormField, Input, Textarea } from '@/components/ui';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { MoneyInput } from '@/features/accounting/components/MoneyInput';
import { assetOpAction } from '../actions';
import type { AssetOp } from '../api';
import type { AcquisitionType, Asset, Custodian, Location } from '../types';
import { ACQUISITION } from './labels';
import { DetailSelect, FADialog, NativeSelect, apiDate, money, todayISO } from './ui';

type Props = { tenantId: string; asset: Asset; locations: Location[]; custodians: Custodian[]; can: Record<string, boolean> };

const OPS: { op: AssetOp; label: string; perm: string; when: Asset['status'][] }[] = [
  { op: 'acquire', label: 'ثبت تحصیل', perm: 'acquire', when: ['draft'] },
  { op: 'opening', label: 'ثبت افتتاحیه', perm: 'acquire', when: ['draft'] },
  { op: 'add-cost', label: 'افزایش بها / مخارج', perm: 'acquire', when: ['cip', 'active', 'fully_depreciated'] },
  { op: 'capitalize', label: 'آماده‌ی بهره‌برداری', perm: 'acquire', when: ['cip'] },
  { op: 'transfer', label: 'انتقال', perm: 'transfer', when: ['draft', 'cip', 'active', 'fully_depreciated', 'inactive'] },
  { op: 'revalue', label: 'تجدید ارزیابی', perm: 'revalue', when: ['active', 'fully_depreciated'] },
  { op: 'impair', label: 'کاهش ارزش', perm: 'impair', when: ['active', 'fully_depreciated'] },
  { op: 'sell', label: 'فروش', perm: 'sell', when: ['cip', 'active', 'fully_depreciated', 'inactive'] },
  { op: 'dispose', label: 'اسقاط / خروج', perm: 'dispose', when: ['cip', 'active', 'fully_depreciated', 'inactive'] },
];

export function AssetOperations({ tenantId, asset, locations, custodians, can }: Props) {
  const [open, setOpen] = useState<AssetOp | null>(null);
  const ops = OPS.filter((o) => o.when.includes(asset.status) && can[o.perm]);
  if (ops.length === 0) return null;
  return (
    <>
      <div className="flex flex-wrap gap-2">
        {ops.map((o) => (
          <Button key={o.op} size="sm" variant={o.op === 'acquire' || o.op === 'opening' ? 'primary' : 'outline'} onClick={() => setOpen(o.op)}>{o.label}</Button>
        ))}
      </div>
      {open && (
        <OpDialog tenantId={tenantId} asset={asset} op={open} title={OPS.find((o) => o.op === open)!.label}
          locations={locations} custodians={custodians} onClose={() => setOpen(null)} />
      )}
    </>
  );
}

function OpDialog({ tenantId, asset, op, title, locations, custodians, onClose }: {
  tenantId: string; asset: Asset; op: AssetOp; title: string; locations: Location[]; custodians: Custodian[]; onClose: () => void;
}) {
  const router = useRouter();
  const [v, setV] = useState<Record<string, string>>({ date: todayISO(), acquisition_type: 'purchase', in_service: '1', in_service_date: todayISO() });
  const [party, setParty] = useState<{ id: string | null; name: string }>({ id: null, name: '' });
  const [cc, setCc] = useState<{ id: string | null; name: string }>({ id: null, name: '' });
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const set = (k: string, val: string) => setV((p) => ({ ...p, [k]: val }));

  const body = (): object => {
    const d = apiDate(v.date);
    switch (op) {
      case 'acquire':
        return { acquisition_type: v.acquisition_type, date: d, cost: v.cost || '0', vat: v.vat || '0', counterparty_detail_id: party.id,
          invoice_no: v.invoice_no, invoice_date: apiDate(v.invoice_date ?? ''), in_service_date: v.in_service === '1' ? apiDate(v.in_service_date) : undefined,
          description: v.description };
      case 'opening':
        return { date: d, original_cost: v.cost || '0', prior_accumulated_depreciation: v.accdep || '0', remaining_life_months: Number(v.remaining) || 0,
          acquisition_date: apiDate(v.acquisition_date ?? ''), in_service_date: v.in_service === '1' ? apiDate(v.in_service_date) : undefined, description: v.description };
      case 'add-cost':
        return { date: d, amount: v.amount || '0', vat: v.vat || '0', counterparty_detail_id: party.id, reference_no: v.reference,
          extend_life_months: Number(v.extend) || 0, description: v.description };
      case 'capitalize':
        return { in_service_date: d, useful_life_months: Number(v.life) || 0, description: v.description };
      case 'transfer':
        return { date: d, location_id: v.location_id || null, custodian_id: v.custodian_id || null, cost_center_detail_id: cc.id, reason: v.reason };
      case 'revalue':
        return { date: d, fair_value: v.amount || '0', reason: v.reason, reference_no: v.reference };
      case 'impair':
        return { date: d, amount: v.amount || '0', reason: v.reason, reference_no: v.reference };
      default: // sell | dispose
        return { date: d, proceeds: v.amount || '0', counterparty_detail_id: party.id, reason: v.reason, reference_no: v.reference, description: v.description };
    }
  };

  const submit = () => {
    setError(null);
    start(async () => {
      const r = await assetOpAction(tenantId, asset.id, op, body());
      if (r.status === 'error') return setError(r.message);
      onClose();
      router.refresh();
    });
  };

  const field = (label: string, node: ReactNode, hint?: string) => <FormField label={label} hint={hint}>{node}</FormField>;
  const date = (label: string, k = 'date') => field(label, <JalaliDateInput value={v[k] ?? ''} onChange={(x) => set(k, x)} />);
  const amount = (label: string, k = 'amount') => field(label, <MoneyInput value={v[k] ?? ''} onChange={(x) => set(k, x)} />);
  const text = (label: string, k: string) => field(label, <Input value={v[k] ?? ''} onChange={(e) => set(k, e.target.value)} />);
  const partyField = (label: string) => field(label,
    <DetailSelect tenantId={tenantId} kind="person" value={party.id} label={party.name} onChange={(id, name) => setParty({ id, name })} />,
    'از تفصیلی‌های اشخاص حسابداری؛ پرداخت/دریافت با خزانه‌داری');
  const inService = (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" className="h-4 w-4" checked={v.in_service === '1'} onChange={(e) => set('in_service', e.target.checked ? '1' : '0')} />
      آماده‌ی بهره‌برداری است (بدون آن: دارایی در جریان تکمیل)
    </label>
  );

  return (
    <FADialog title={`${title} — ${asset.asset_code} ${asset.title}`} onClose={onClose} wide={op === 'acquire' || op === 'opening'}>
      {error && <Alert variant="danger">{error}</Alert>}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {op === 'acquire' && <>
          {field('روش تحصیل', <NativeSelect value={v.acquisition_type} onChange={(x) => set('acquisition_type', x)}>
            {(['purchase', 'owner_contribution', 'free', 'transfer_in', 'other'] as AcquisitionType[]).map((t) => <option key={t} value={t}>{ACQUISITION[t]}</option>)}
          </NativeSelect>)}
          {date('تاریخ تحصیل')}
          {amount('بهای تحصیل (ریال)', 'cost')}
          {v.acquisition_type === 'purchase' && amount('ارزش افزوده‌ی قابل استرداد (ریال)', 'vat')}
          {v.acquisition_type !== 'free' && partyField(v.acquisition_type === 'owner_contribution' ? 'شریک' : 'فروشنده / طرف حساب')}
          {text('شماره فاکتور', 'invoice_no')}
          {date('تاریخ فاکتور', 'invoice_date')}
          <div className="md:col-span-2">{inService}</div>
          {v.in_service === '1' && date('تاریخ بهره‌برداری', 'in_service_date')}
        </>}
        {op === 'opening' && <>
          {date('تاریخ افتتاحیه (آغاز استهلاک در این سیستم)')}
          {date('تاریخ تحصیل اصلی', 'acquisition_date')}
          {amount('بهای اولیه (ریال)', 'cost')}
          {amount('استهلاک انباشته‌ی پیشین (ریال)', 'accdep')}
          {field('عمر مفید باقی‌مانده (ماه)', <Input inputMode="numeric" value={v.remaining ?? ''} onChange={(e) => set('remaining', e.target.value.replace(/\D/g, ''))} dir="ltr" />)}
          <div className="text-sm text-[var(--text-secondary)] self-end pb-2">ارزش دفتری افتتاحیه: <b>{money(Number(v.cost || 0) - Number(v.accdep || 0))}</b></div>
          <div className="md:col-span-2">{inService}</div>
          {v.in_service === '1' && date('تاریخ بهره‌برداری اصلی', 'in_service_date')}
        </>}
        {op === 'add-cost' && <>
          {date('تاریخ')}
          {amount('مبلغ (ریال)')}
          {amount('ارزش افزوده (ریال)', 'vat')}
          {partyField('طرف حساب')}
          {text('شماره مرجع', 'reference')}
          {asset.status !== 'cip' && field('افزایش عمر مفید (ماه)', <Input inputMode="numeric" value={v.extend ?? ''} onChange={(e) => set('extend', e.target.value.replace(/\D/g, ''))} dir="ltr" />, 'برای بهسازی اساسی؛ خالی = بدون تغییر')}
        </>}
        {op === 'capitalize' && <>
          {date('تاریخ بهره‌برداری')}
          {field('عمر مفید (ماه)', <Input inputMode="numeric" value={v.life ?? ''} placeholder={String(asset.useful_life_months)} onChange={(e) => set('life', e.target.value.replace(/\D/g, ''))} dir="ltr" />)}
          <div className="md:col-span-2 text-sm text-[var(--text-secondary)]">بهای {money(asset.cost)} از «در جریان تکمیل» به دارایی آماده‌ی بهره‌برداری منتقل می‌شود و استهلاک از این تاریخ شروع می‌شود.</div>
        </>}
        {op === 'transfer' && <>
          {date('تاریخ انتقال')}
          {field('محل مقصد', <NativeSelect value={v.location_id ?? ''} onChange={(x) => set('location_id', x)}>
            <option value="">بدون تغییر ({asset.location_name || '—'})</option>
            {locations.filter((l) => l.is_active && l.id !== asset.location_id).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </NativeSelect>)}
          {field('تحویل‌گیرنده‌ی جدید', <NativeSelect value={v.custodian_id ?? ''} onChange={(x) => set('custodian_id', x)}>
            <option value="">بدون تغییر ({asset.custodian_name || '—'})</option>
            {custodians.filter((c) => c.is_active && c.id !== asset.custodian_id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </NativeSelect>)}
          {field('مرکز هزینه‌ی جدید', <DetailSelect tenantId={tenantId} kind="cost_center" value={cc.id} label={cc.name} onChange={(id, name) => setCc({ id, name })} />, `فعلی: ${asset.cost_center_name || '—'}`)}
          {text('دلیل', 'reason')}
        </>}
        {op === 'revalue' && <>
          {date('تاریخ')}
          {amount('ارزش منصفانه‌ی جدید (ریال)')}
          <div className="text-sm text-[var(--text-secondary)] self-end pb-2">ارزش دفتری فعلی: <b>{money(asset.net_book_value)}</b></div>
          {text('دلیل (مثلاً گزارش کارشناس رسمی)', 'reason')}
          {text('شماره مرجع', 'reference')}
        </>}
        {op === 'impair' && <>
          {date('تاریخ')}
          {amount('مبلغ کاهش ارزش (ریال)')}
          <div className="text-sm text-[var(--text-secondary)] self-end pb-2">ارزش دفتری فعلی: <b>{money(asset.net_book_value)}</b></div>
          {text('دلیل', 'reason')}
        </>}
        {(op === 'sell' || op === 'dispose') && <>
          {date(op === 'sell' ? 'تاریخ فروش' : 'تاریخ اسقاط/خروج')}
          {amount(op === 'sell' ? 'مبلغ فروش (ریال)' : 'مبلغ دریافتی (اختیاری، ریال)')}
          {partyField(op === 'sell' ? 'خریدار' : 'طرف حساب (در صورت دریافت مبلغ)')}
          {text('دلیل', 'reason')}
          {text('شماره مرجع', 'reference')}
          <div className="md:col-span-2 text-sm text-[var(--text-secondary)]">
            استهلاک تا تاریخ واگذاری خودکار ثبت می‌شود؛ سود/زیان = مبلغ − ارزش دفتری (فعلی {money(asset.net_book_value)}).
          </div>
        </>}
        {(op === 'acquire' || op === 'add-cost' || op === 'capitalize' || op === 'sell' || op === 'dispose' || op === 'opening') && (
          <div className="md:col-span-2">{field('شرح', <Textarea rows={2} value={v.description ?? ''} onChange={(e) => set('description', e.target.value)} />)}</div>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-[var(--border-secondary)] pt-4">
        <Button variant="ghost" onClick={onClose}>انصراف</Button>
        <Button onClick={submit} loading={pending}>ثبت</Button>
      </div>
    </FADialog>
  );
}
