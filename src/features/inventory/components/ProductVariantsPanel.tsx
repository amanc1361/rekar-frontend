'use client';

import { useMemo, useState, useTransition } from 'react';
import Link from 'next/link';
import { Layers, Sparkles, Check, Barcode as BarcodeIcon, ExternalLink, AlertCircle } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { generateVariantsAction, updateVariantAction } from '@/features/inventory/actions';
import { cn, toFa } from '@/lib/utils';
import type { Product } from '@/types/api';

type Props = { tenantId: string; product: Product };

/**
 * ProductVariantsPanel — واریانت با موجودی جدا (رنگ / سایز / جنس).
 * محورها از گزینه‌های «انتخابی» همین کالا می‌آیند؛ هر ترکیب یک کالای فرزند با
 * کد، بارکد و موجودی مستقل می‌شود. کاردکس/انبارگردانی/گزارش‌ها برای هر واریانت جدا کار می‌کنند.
 */
export function ProductVariantsPanel({ tenantId, product }: Props) {
  const axes = useMemo(() => (product.options ?? []).filter((o) => o.kind === 'select' && o.values.length > 0), [product.options]);
  const [selectedAxes, setSelectedAxes] = useState<string[]>(axes.map((a) => a.key));
  const [variants, setVariants] = useState<Product[]>(product.variants ?? []);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<Record<string, string>>({}); // variantId → barcode draft

  const comboCount = useMemo(
    () => axes.filter((a) => selectedAxes.includes(a.key)).reduce((n, a) => n * a.values.filter((v) => v.is_active).length, 1),
    [axes, selectedAxes],
  );

  const generate = () => {
    setError(null); setOkMsg(null);
    startTransition(async () => {
      const r = await generateVariantsAction(tenantId, product.id, selectedAxes);
      if (r.status === 'success') { setVariants(r.data); setOkMsg(`${toFa(r.data.length)} واریانت آماده است`); }
      else setError(r.message);
    });
  };

  const saveBarcode = (v: Product) => {
    const bc = editing[v.id] ?? v.barcode ?? '';
    startTransition(async () => {
      const r = await updateVariantAction(tenantId, v.id, { barcode: bc, is_active: v.is_active });
      if (r.status === 'success') {
        setVariants((p) => p.map((x) => (x.id === v.id ? { ...x, barcode: bc } : x)));
        setEditing((e) => { const n = { ...e }; delete n[v.id]; return n; });
      } else setError(r.message);
    });
  };
  const toggleActive = (v: Product) => {
    startTransition(async () => {
      const r = await updateVariantAction(tenantId, v.id, { barcode: v.barcode ?? '', is_active: !v.is_active });
      if (r.status === 'success') setVariants((p) => p.map((x) => (x.id === v.id ? { ...x, is_active: !v.is_active } : x)));
      else setError(r.message);
    });
  };

  if (product.parent_product_id) return null; // فرزند خودش پنل واریانت ندارد

  return (
    <div className="mt-6 rounded-xl border border-[var(--border-primary)] bg-[var(--bg-primary)] overflow-hidden">
      <div className="px-5 py-4 border-b border-[var(--border-primary)] flex items-center gap-2">
        <Layers size={18} className="text-[var(--color-brand-600)]" />
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">واریانت‌ها (رنگ، سایز، جنس)</h2>
          <p className="text-xs text-[var(--text-tertiary)]">هر ترکیب، کالایی مستقل با کد، بارکد و موجودی جدا — مناسب پوشاک و کفش</p>
        </div>
      </div>

      <div className="p-5 space-y-5">
        {axes.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--border-primary)] p-5 text-sm text-[var(--text-secondary)] flex items-start gap-2">
            <AlertCircle size={16} className="shrink-0 mt-0.5 text-[var(--text-tertiary)]" />
            <span>
              ابتدا در بخش «قیمت‌گذاری و گزینه‌ها» یک گزینه‌ی <b>انتخابی</b> (مثلاً «رنگ» با مقادیر قرمز، آبی) بسازید و ذخیره کنید. سپس اینجا ترکیب‌ها ساخته می‌شوند.
            </span>
          </div>
        ) : (
          <>
            {/* محورها */}
            <section>
              <h3 className="text-sm font-medium text-[var(--text-primary)] mb-2">محورهای واریانت</h3>
              <div className="flex flex-wrap gap-2">
                {axes.map((a) => {
                  const on = selectedAxes.includes(a.key);
                  return (
                    <button key={a.key} type="button" aria-pressed={on}
                      onClick={() => setSelectedAxes((s) => (on ? s.filter((k) => k !== a.key) : [...s, a.key]))}
                      className={cn('inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors',
                        on ? 'border-[var(--color-brand-600)] bg-[var(--color-brand-600)] text-white' : 'border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--text-tertiary)]')}>
                      {on && <Check size={13} />}
                      {a.label}
                      <span className={cn('text-[11px]', on ? 'text-white/80' : 'text-[var(--text-tertiary)]')}>({toFa(a.values.filter((v) => v.is_active).length)})</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center justify-between gap-3 flex-wrap">
                <p className="text-xs text-[var(--text-tertiary)]">
                  {selectedAxes.length === 0 ? 'حداقل یک محور انتخاب کنید' : <>{toFa(comboCount)} ترکیب ساخته می‌شود — ترکیب‌های موجود دوباره ساخته نمی‌شوند</>}
                </p>
                <Button onClick={generate} loading={pending} disabled={selectedAxes.length === 0 || comboCount > 200} iconStart={<Sparkles size={14} />}>
                  {variants.length ? 'به‌روزرسانی ترکیب‌ها' : 'ساخت ترکیب‌ها'}
                </Button>
              </div>
              {comboCount > 200 && <p className="mt-1 text-xs text-[var(--danger)]">بیش از ۲۰۰ ترکیب — مقادیر یا محورها را کم کنید.</p>}
            </section>

            {error && <p className="text-sm text-[var(--danger)]">{error}</p>}
            {okMsg && <p className="text-sm text-[var(--success)] flex items-center gap-1"><Check size={14} />{okMsg}</p>}

            {/* جدول واریانت‌ها */}
            {variants.length > 0 && (
              <section>
                <h3 className="text-sm font-medium text-[var(--text-primary)] mb-2">{toFa(variants.length)} واریانت</h3>
                {/* موبایل: کارت / دسکتاپ: جدول */}
                <div className="md:hidden space-y-2">
                  {variants.map((v) => (
                    <div key={v.id} className={cn('rounded-lg border border-[var(--border-primary)] p-3', !v.is_active && 'opacity-60')}>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[var(--text-primary)] truncate">{v.variant_label}</div>
                          <div className="text-[11px] font-mono text-[var(--text-tertiary)]">{v.code}</div>
                        </div>
                        <Link href={`/tenants/${tenantId}/inventory/products/${v.id}`} className="text-[var(--color-brand-600)]" title="جزئیات و موجودی"><ExternalLink size={14} /></Link>
                      </div>
                      <div className="flex items-center gap-2">
                        <Input value={editing[v.id] ?? v.barcode ?? ''} onChange={(e) => setEditing((s) => ({ ...s, [v.id]: e.target.value }))} placeholder="بارکد" dir="ltr" className="h-8 flex-1" />
                        {editing[v.id] !== undefined && <Button size="sm" onClick={() => saveBarcode(v)}>ذخیره</Button>}
                        <button type="button" onClick={() => toggleActive(v)} className="text-xs text-[var(--text-secondary)] underline underline-offset-2">{v.is_active ? 'غیرفعال' : 'فعال'}</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="hidden md:block rounded-lg border border-[var(--border-primary)] overflow-hidden">
                  <table className="w-full text-sm">
                    <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                      <tr>
                        <th className="px-3 py-2 text-start">واریانت</th>
                        <th className="px-3 py-2 text-start w-36">کد</th>
                        <th className="px-3 py-2 text-start w-52">بارکد</th>
                        <th className="px-3 py-2 text-center w-20">فعال</th>
                        <th className="px-3 py-2 w-24"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {variants.map((v) => (
                        <tr key={v.id} className={cn('border-t border-[var(--border-primary)]', !v.is_active && 'opacity-60')}>
                          <td className="px-3 py-2">
                            <div className="flex flex-wrap gap-1">
                              {Object.entries(v.variant_attrs ?? {}).map(([k, val]) => (
                                <span key={k} className="inline-flex items-center gap-1 rounded-md bg-[var(--bg-secondary)] px-2 py-0.5 text-xs"><span className="text-[var(--text-tertiary)]">{k}:</span><span className="text-[var(--text-primary)]">{val}</span></span>
                              ))}
                            </div>
                          </td>
                          <td className="px-3 py-2 font-mono text-xs text-[var(--text-tertiary)]">{v.code}</td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-1">
                              <BarcodeIcon size={13} className="text-[var(--text-tertiary)] shrink-0" />
                              <Input value={editing[v.id] ?? v.barcode ?? ''} onChange={(e) => setEditing((s) => ({ ...s, [v.id]: e.target.value }))} placeholder="—" dir="ltr" className="h-8" />
                              {editing[v.id] !== undefined && <Button size="sm" onClick={() => saveBarcode(v)}>ذخیره</Button>}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-center">
                            <input type="checkbox" checked={v.is_active} onChange={() => toggleActive(v)} className="w-4 h-4" aria-label="فعال" />
                          </td>
                          <td className="px-3 py-2 text-end">
                            <Link href={`/tenants/${tenantId}/inventory/products/${v.id}`} className="inline-flex items-center gap-1 text-xs text-[var(--color-brand-600)] hover:underline underline-offset-2">
                              موجودی <ExternalLink size={12} />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="mt-2 text-xs text-[var(--text-tertiary)]">
                  موجودی هر واریانت جداگانه با رسید انبار وارد می‌شود. در فاکتور و صندوق، خود واریانت (مثلاً «پیراهن — قرمز / L») انتخاب می‌شود؛ کالای مادر قابل فروش نیست.
                </p>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
