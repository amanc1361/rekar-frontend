'use client';

import { Input } from '@/components/ui';

const SCALE = 4; // دقت مقدار ردیف (numeric(20,4) در سرور)

/** رشته‌ی عدد اعشاری (رقم فارسی/لاتین) ← [عدد صحیح مقیاس‌شده، تعداد رقم اعشار]؛ بدون Floating Point */
export const normalizeSurfaceNumber = (v: string) => v.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[٫,]/g, '.').trim();

function parse(v: string): [bigint, number] | null {
  const s = normalizeSurfaceNumber(v);
  if (!/^\d+(\.\d+)?$/.test(s) && !/^\d*\.\d+$/.test(s)) return null;
  const [i, f = ''] = s.split('.');
  return [BigInt((i || '0') + f), f.length];
}

/** مقدار = طول × عرض × تعداد، گرد به ۴ رقم اعشار (نیم به بالا؛ همان قاعده‌ی سرور). ورودی ناقص ← '' */
export function surfaceQuantity(length: string, width: string, count = '1'): string {
  const a = parse(length);
  const b = parse(width);
  const c = parse(count);
  if (!a || !b || !c || a[0] <= 0n || b[0] <= 0n || c[0] <= 0n || c[0] % (10n ** BigInt(c[1])) !== 0n) return '';
  let v = a[0] * b[0] * (c[0] / (10n ** BigInt(c[1])));
  let scale = a[1] + b[1];
  if (scale > SCALE) {
    const div = 10n ** BigInt(scale - SCALE);
    v = (v + div / 2n) / div;
    scale = SCALE;
  }
  const str = v.toString().padStart(scale + 1, '0');
  const out = scale ? `${str.slice(0, -scale)}.${str.slice(-scale)}` : str;
  return out.includes('.') ? out.replace(/\.?0+$/, '') : out;
}

/** ردیف فرعی ابعاد برای کالای سطحی فاکتور فروش: طول و عرض (اعشاری) و تعداد ← مقدار محاسبه‌شده */
export function SurfaceDimensions({ line, unitName, onChange }: {
  line: { length?: string | null; width?: string | null; piece_count?: string | null; quantity: string }; unitName: string; onChange: (length: string, width: string, count: string) => void;
}) {
  const length = line.length ?? '';
  const width = line.width ?? '';
  const count = line.piece_count ?? '1';
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-secondary)]">
      <span>ابعاد ({unitName}):</span>
      <span>طول</span>
      <Input aria-label="طول" inputMode="decimal" dir="ltr" className="h-8 w-24" value={length} onChange={(e) => onChange(e.target.value, width, count)} />
      <span>×</span>
      <span>عرض</span>
      <Input aria-label="عرض" inputMode="decimal" dir="ltr" className="h-8 w-24" value={width} onChange={(e) => onChange(length, e.target.value, count)} />
      <span>×</span>
      <label className="flex items-center gap-2">
        <span>تعداد</span>
        <Input aria-label="تعداد کالای سطحی" inputMode="numeric" dir="ltr" className="h-8 w-20" value={count} onChange={(e) => onChange(length, width, e.target.value)} />
      </label>
      <span>متراژ کل: {line.quantity ? `${Number(line.quantity).toLocaleString('fa-IR', { maximumFractionDigits: 4 })} ${unitName}` : 'طول، عرض و تعداد را وارد کنید'}</span>
    </div>
  );
}
