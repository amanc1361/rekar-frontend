'use client';

import { useState, useTransition, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Save } from 'lucide-react';
import {
  Alert, Button, Card, CardContent, FormField, Input,
} from '@/components/ui';
import { ProductPicker } from '@/features/inventory/components/ProductPicker';
import { listBOMsAction, getBOMAction, createOrderAction } from '@/features/manufacturing/actions';
import { listWarehousesAction } from '@/features/inventory/actions/warehouses';
import { listCostCentersAction } from '@/features/accounting/actions/cost_center_project';
import type { Product } from '@/types/api';
import type { BillOfMaterials } from '@/features/manufacturing/types';
import { JalaliDateInput } from '@/features/accounting/components/JalaliCalender';
import { formatNumber } from '@/lib/utils';

export function CreateOrderForm({ tenantId }: { tenantId: string }) {
  const router = useRouter();

  const [product, setProduct] = useState<Product | null>(null);
  const [boms, setBoms] = useState<BillOfMaterials[]>([]);
  const [bomId, setBomId] = useState('');
  const [plannedQuantity, setPlannedQuantity] = useState('');
  const [orderNo, setOrderNo] = useState('');
  const [plannedStart, setPlannedStart] = useState('');
  const [plannedEnd, setPlannedEnd] = useState('');
  const [notes, setNotes] = useState('');
  const [costAllocMethod, setCostAllocMethod] = useState('by_actual_materials');
  const [scrapMethod, setScrapMethod] = useState('absorb');
  // انبار مبدأ مواد (حواله‌ها) و مقصد محصول (رسیدها) — حواله/رسید بدون انبار، این‌ها را به کار می‌برند
  const [warehouses, setWarehouses] = useState<{ id: string; name: string; is_default?: boolean }[]>([]);
  const [sourceWh, setSourceWh] = useState('');
  const [destWh, setDestWh] = useState('');
  // مرکز هزینه‌ی تولیدی: تفصیلی جذب دستمزد/سربار این سفارش
  const [costCenters, setCostCenters] = useState<{ id: string; name: string }[]>([]);
  const [costCenterId, setCostCenterId] = useState('');
  // جزئیات کامل فرمول (با ردیف‌ها) برای برآورد مواد لازم — ردیف فهرست، ردیف‌های فرمول را ندارد
  const [bomDetail, setBomDetail] = useState<BillOfMaterials | null>(null);

  const [bomsLoading, setBomsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // وقتی product تغییر کند، BOM های آن را بارگذاری کن
  useEffect(() => {
    setBomId('');
    setBoms([]);
    if (!product) return;
    setBomsLoading(true);
    (async () => {
      const r = await listBOMsAction(tenantId, { product_id: product.id, is_active: true });
      setBomsLoading(false);
      if (r.status === 'success') {
        const list = r.data.data ?? [];
        setBoms(list);
        const def = list.find((b) => b.is_default) ?? list[0];
        if (def) setBomId(def.id);
      }
    })();
  }, [product, tenantId]);

  useEffect(() => {
    listWarehousesAction(tenantId).then((r) => {
      if (r.status !== 'success') return;
      const list = r.data.filter((w) => (w as { is_active?: boolean }).is_active !== false);
      setWarehouses(list);
      const def = list.find((w) => w.is_default) ?? list[0];
      if (def) {
        setSourceWh((v) => v || def.id);
        setDestWh((v) => v || def.id);
      }
    });
    listCostCentersAction(tenantId, 'production').then((r) => {
      if (r.status !== 'success') return;
      const list = r.data.filter((c) => c.is_active).map((c) => ({ id: c.id, name: c.name }));
      setCostCenters(list);
      setCostCenterId((v) => v || list[0]?.id || '');
    });
  }, [tenantId]);

  useEffect(() => {
    setBomDetail(null);
    if (!bomId) return;
    let alive = true;
    getBOMAction(tenantId, bomId).then((r) => {
      if (alive && r.status === 'success') setBomDetail(r.data);
    });
    return () => {
      alive = false;
    };
  }, [bomId, tenantId]);

  const selectedBOM = bomDetail && bomDetail.id === bomId ? bomDetail : null;

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!product) {
      setError('محصول الزامی است');
      return;
    }
    if (!bomId) {
      setError('فرمول ساخت الزامی است');
      return;
    }
    if (!plannedQuantity.trim() || Number(plannedQuantity) <= 0) {
      setError('تعداد برنامه‌ریزی‌شده باید بزرگ‌تر از صفر باشد');
      return;
    }
    if (!sourceWh || !destWh) {
      setError('انبار مبدأ مواد و انبار مقصد محصول را انتخاب کنید');
      return;
    }

    startTransition(async () => {
      const r = await createOrderAction(tenantId, {
        order_no: orderNo.trim() || undefined,
        product_id: product.id,
        bom_id: bomId,
        planned_quantity: plannedQuantity.trim(),
        planned_start_date: plannedStart || undefined,
        planned_end_date: plannedEnd || undefined,
        cost_alloc_method: costAllocMethod,
        scrap_method: scrapMethod,
        source_warehouse_id: sourceWh || undefined,
        destination_warehouse_id: destWh || undefined,
        cost_center_id: costCenterId || undefined,
        notes: notes.trim() || undefined,
      });
      if (r.status === 'error') {
        setError(r.message);
        return;
      }
      router.push(`/tenants/${tenantId}/manufacturing/orders/${r.data.id}`);
    });
  }

  // برآورد مواد لازم بر اساس BOM
  const requiredMaterials = selectedBOM && plannedQuantity
    ? selectedBOM.items.map((it) => {
        const factor = Number(plannedQuantity) / Number(selectedBOM.output_quantity || 1);
        const baseQty = Number(it.quantity) * factor;
        const wastageFactor = 1 + Number(it.wastage_percent || 0) / 100;
        const totalQty = baseQty * wastageFactor;
        return {
          name: it.component_name,
          code: it.component_code,
          qty: totalQty.toFixed(4),
          unit: it.unit,
        };
      })
    : [];

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <Card>
        <CardContent className="p-5 space-y-4">
          <FormField label="محصول" required>
            <ProductPicker
              tenantId={tenantId}
              value={product}
              onChange={setProduct}
              placeholder="جستجوی محصول..."
            />
          </FormField>

          <FormField label="فرمول ساخت" required hint={bomsLoading ? 'در حال بارگذاری...' : ''}>
            <select
              value={bomId}
              onChange={(e) => setBomId(e.target.value)}
              disabled={!product || bomsLoading || boms.length === 0}
              className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm disabled:opacity-50"
            >
              {!product ? (
                <option value="">ابتدا محصول را انتخاب کنید</option>
              ) : boms.length === 0 ? (
                <option value="">هیچ فرمول فعالی برای این محصول وجود ندارد</option>
              ) : (
                <>
                  <option value="">انتخاب فرمول...</option>
                  {boms.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.is_default ? '(پیش‌فرض)' : ''} — نسخه {b.version}
                    </option>
                  ))}
                </>
              )}
            </select>
          </FormField>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="تعداد برنامه‌ریزی‌شده" required>
              <Input
                type="number"
                value={plannedQuantity}
                onChange={(e) => setPlannedQuantity(e.target.value)}
                dir="ltr"
                min={0}
                step="0.0001"
                required
              />
            </FormField>
            <FormField label="شماره سفارش" hint="اگر خالی باشد، خودکار تولید می‌شود">
              <Input value={orderNo} onChange={(e) => setOrderNo(e.target.value)} dir="ltr" />
            </FormField>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="انبار مبدأ مواد" required hint="حواله‌ی مواد از این انبار">
              <select value={sourceWh} onChange={(e) => setSourceWh(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm">
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
            <FormField label="انبار مقصد محصول" required hint="رسید محصول به این انبار">
              <select value={destWh} onChange={(e) => setDestWh(e.target.value)}
                className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm">
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </FormField>
          </div>

          <FormField label="مرکز هزینه‌ی تولیدی" hint={costCenters.length === 0 ? 'مرکز هزینه‌ی تولیدی تعریف نشده؛ برای جذب دستمزد و سربار یکی تعریف کنید' : 'جذب دستمزد و سربار این سفارش به این مرکز'}>
            <select value={costCenterId} onChange={(e) => setCostCenterId(e.target.value)} aria-label="مرکز هزینه‌ی تولیدی"
              className="w-full h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)] text-sm">
              {costCenters.length === 0 && <option value="">—</option>}
              {costCenters.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </FormField>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <FormField label="تاریخ شروع برنامه‌ریزی‌شده">
              <JalaliDateInput value={plannedStart} onChange={(isoDate) => setPlannedStart(isoDate)} />
            </FormField>
            <FormField label="تاریخ پایان برنامه‌ریزی‌شده">
              <JalaliDateInput value={plannedEnd} onChange={(isoDate) => setPlannedEnd(isoDate)} />
            </FormField>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="روش محاسبه بهای تمام‌شده">
              <select
                value={costAllocMethod}
                onChange={(e) => setCostAllocMethod(e.target.value)}
                className="h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]"
              >
                <option value="by_actual_materials">بر اساس مواد واقعی مصرف‌شده (دقیق)</option>
                <option value="by_quantity">بر اساس تعداد تولیدشده (ساده)</option>
              </select>
            </FormField>
            <FormField label="نحوه‌ی لحاظ ضایعات">
              <select
                value={scrapMethod}
                onChange={(e) => setScrapMethod(e.target.value)}
                className="h-11 w-full rounded-md border bg-[var(--bg-primary)] px-3 text-sm border-[var(--border-primary)]"
              >
                <option value="absorb">سرشکن روی محصول سالم</option>
                <option value="separate">انتقال به حساب ضایعات</option>
              </select>
            </FormField>
          </div>

          <FormField label="یادداشت">
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </FormField>
        </CardContent>
      </Card>

      {selectedBOM && Number(plannedQuantity) > 0 && (
        <Card>
          <CardContent className="p-5">
            <h3 className="font-semibold mb-3">مواد لازم برای این سفارش</h3>
            <p className="text-xs text-[var(--text-tertiary)] mb-3">
              این فرمول هر اجرا {selectedBOM.output_quantity} {selectedBOM.output_unit} تولید می‌کند.
              {Number(selectedBOM.minutes_per_unit || 0) > 0 && <> زمان تخمینی این دستور: {formatNumber(Number(selectedBOM.minutes_per_unit) * Number(plannedQuantity || 0))} دقیقه.</>}
              برای ساخت {plannedQuantity} عدد، مواد زیر لازم است:
            </p>
            <table className="w-full text-sm">
              <thead className="text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="text-right font-medium pb-2">ماده</th>
                  <th className="text-end font-medium pb-2">مقدار لازم</th>
                </tr>
              </thead>
              <tbody>
                {requiredMaterials.map((m, i) => (
                  <tr key={i} className="border-t border-[var(--border-secondary)]">
                    <td className="py-2">
                      <div className="font-medium">{m.name}</div>
                      <div className="text-xs text-[var(--text-tertiary)] tabular-nums">{m.code}</div>
                    </td>
                    <td className="py-2 text-end tabular-nums">{m.qty} {m.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => router.back()} disabled={pending}>
          انصراف
        </Button>
        <Button type="submit" loading={pending} iconStart={<Save size={14} />}>
          ایجاد سفارش
        </Button>
      </div>
    </form>
  );
}
