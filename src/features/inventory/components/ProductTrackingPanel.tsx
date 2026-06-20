'use client';

import { useState, useEffect, useTransition, useCallback } from 'react';
import { Card, CardContent, Button, Badge, Alert } from '@/components/ui';
import { Plus, Printer, Package, Hash } from 'lucide-react';
import {
  listBatchesAction, createBatchAction,
  listSerialsAction, createSerialsAction, updateSerialStatusAction,
} from '@/features/inventory/actions';
import { Barcode, QRCodeView } from '@/features/inventory/components/Barcode';
import { toPersianDigits, formatIsoJalali } from '@/lib/utils/jalali';
import type { Product, Warehouse, InventoryBatch, InventorySerial, SerialStatus } from '@/types/api';

const SERIAL_STATUS: Record<SerialStatus, { label: string; variant: 'default' | 'info' | 'success' | 'danger' | 'warning' }> = {
  in_stock: { label: 'موجود', variant: 'success' },
  sold: { label: 'فروخته‌شده', variant: 'default' },
  returned: { label: 'مرجوعی', variant: 'warning' },
  defective: { label: 'معیوب', variant: 'danger' },
  reserved: { label: 'رزرو', variant: 'info' },
};

type Props = { tenantId: string; product: Product; warehouses: Warehouse[] };

export function ProductTrackingPanel({ tenantId, product, warehouses }: Props) {
  return (
    <div className="space-y-6 mt-6">
      {product.barcode && <BarcodeLabel product={product} />}
      {product.tracking_mode === 'batch' && <BatchPanel tenantId={tenantId} product={product} warehouses={warehouses} />}
      {product.tracking_mode === 'serial' && <SerialPanel tenantId={tenantId} product={product} warehouses={warehouses} />}
    </div>
  );
}

// ── برچسب بارکد قابل چاپ ──────────────────────────────────────
function BarcodeLabel({ product }: { product: Product }) {
  function printLabel() {
    window.print();
  }
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold">برچسب بارکد</h2>
          <Button variant="outline" size="sm" onClick={printLabel} iconStart={<Printer size={14} />}>چاپ برچسب</Button>
        </div>
        <div className="print-label flex items-center gap-6 p-4 rounded-lg border border-[var(--border-primary)] bg-white w-fit">
          <div className="text-center">
            <div className="text-xs text-black mb-1 font-medium">{product.name}</div>
            <Barcode value={product.barcode} />
          </div>
          <QRCodeView value={product.barcode} size={80} />
        </div>
        <p className="text-xs text-[var(--text-muted)] mt-2">
          کد: <span className="font-mono" dir="ltr">{product.barcode}</span>
        </p>
      </CardContent>
    </Card>
  );
}

// ── مدیریت بچ ─────────────────────────────────────────────────
function BatchPanel({ tenantId, product, warehouses }: Props) {
  const [batches, setBatches] = useState<InventoryBatch[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [batchNumber, setBatchNumber] = useState('');
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? '');
  const [mfgDate, setMfgDate] = useState('');
  const [expDate, setExpDate] = useState('');
  const [qty, setQty] = useState('');
  const [cost, setCost] = useState('');

  const reload = useCallback(() => {
    startTransition(async () => {
      const r = await listBatchesAction(tenantId, product.id);
      if (r.status === 'success') setBatches(r.data);
    });
  }, [tenantId, product.id]);

  useEffect(() => { reload(); }, [reload]);

  function create() {
    if (!batchNumber.trim()) { setError('شماره بچ الزامی است'); return; }
    setError(null);
    startTransition(async () => {
      const r = await createBatchAction(tenantId, {
        product_id: product.id, warehouse_id: warehouseId, batch_number: batchNumber,
        manufacture_date: mfgDate || undefined, expiry_date: expDate || undefined,
        quantity: qty || '0', unit_cost: cost || '0',
      });
      if (r.status === 'error') setError(r.message);
      else {
        setShowForm(false); setBatchNumber(''); setMfgDate(''); setExpDate(''); setQty(''); setCost('');
        reload();
      }
    });
  }

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold flex items-center gap-2"><Package size={16} /> بچ / سری ساخت</h2>
          {!showForm && <Button variant="outline" size="sm" onClick={() => setShowForm(true)} iconStart={<Plus size={14} />}>بچ جدید</Button>}
        </div>
        {error && <Alert variant="danger" className="mb-3">{error}</Alert>}

        {showForm && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4 p-3 rounded-lg bg-[var(--bg-secondary)]">
            <Field label="شماره بچ"><input value={batchNumber} onChange={(e) => setBatchNumber(e.target.value)} dir="ltr" className={inputCls} /></Field>
            <Field label="انبار">
              <select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} className={inputCls}>
                {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </Field>
            <Field label="مقدار"><input type="number" value={qty} onChange={(e) => setQty(e.target.value)} dir="ltr" className={inputCls} /></Field>
            <Field label="تاریخ تولید (میلادی)"><input type="date" value={mfgDate} onChange={(e) => setMfgDate(e.target.value)} dir="ltr" className={inputCls} /></Field>
            <Field label="تاریخ انقضا (میلادی)"><input type="date" value={expDate} onChange={(e) => setExpDate(e.target.value)} dir="ltr" className={inputCls} /></Field>
            <Field label="بهای واحد"><input type="number" value={cost} onChange={(e) => setCost(e.target.value)} dir="ltr" className={inputCls} /></Field>
            <div className="col-span-full flex gap-2">
              <Button variant="primary" size="sm" onClick={create} loading={pending}>ثبت بچ</Button>
              <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>انصراف</Button>
            </div>
          </div>
        )}

        {batches.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] text-center py-4">هنوز بچی ثبت نشده است</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="px-2 py-1 text-start">شماره بچ</th>
                  <th className="px-2 py-1 text-center">موجودی</th>
                  <th className="px-2 py-1 text-center">تاریخ تولید</th>
                  <th className="px-2 py-1 text-center">تاریخ انقضا</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((b) => (
                  <tr key={b.id} className="border-t border-[var(--border-primary)]">
                    <td className="px-2 py-1.5 font-mono" dir="ltr">{b.batch_number}</td>
                    <td className="px-2 py-1.5 text-center tabular-nums">{toPersianDigits(Number(b.quantity))}</td>
                    <td className="px-2 py-1.5 text-center">{b.manufacture_date ? formatIsoJalali(b.manufacture_date) : '—'}</td>
                    <td className="px-2 py-1.5 text-center">{b.expiry_date ? formatIsoJalali(b.expiry_date) : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── مدیریت سریال ──────────────────────────────────────────────
function SerialPanel({ tenantId, product, warehouses }: Props) {
  const [serials, setSerials] = useState<InventorySerial[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const [numbers, setNumbers] = useState('');
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? '');
  const [cost, setCost] = useState('');

  const reload = useCallback(() => {
    startTransition(async () => {
      const r = await listSerialsAction(tenantId, product.id);
      if (r.status === 'success') setSerials(r.data);
    });
  }, [tenantId, product.id]);

  useEffect(() => { reload(); }, [reload]);

  function create() {
    const list = numbers.split(/[\n,،]/).map((s) => s.trim()).filter(Boolean);
    if (list.length === 0) { setError('حداقل یک شماره سریال وارد کنید'); return; }
    setError(null);
    startTransition(async () => {
      const r = await createSerialsAction(tenantId, {
        product_id: product.id, warehouse_id: warehouseId, serial_numbers: list, unit_cost: cost || '0',
      });
      if (r.status === 'error') setError(r.message);
      else { setShowForm(false); setNumbers(''); setCost(''); reload(); }
    });
  }

  function changeStatus(id: string, status: SerialStatus) {
    startTransition(async () => {
      const r = await updateSerialStatusAction(tenantId, id, status);
      if (r.status === 'error') setError(r.message);
      else reload();
    });
  }

  const inStock = serials.filter((s) => s.status === 'in_stock').length;

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Hash size={16} /> شماره سریال
            <Badge variant="success" size="sm">{toPersianDigits(inStock)} موجود</Badge>
          </h2>
          {!showForm && <Button variant="outline" size="sm" onClick={() => setShowForm(true)} iconStart={<Plus size={14} />}>افزودن سریال</Button>}
        </div>
        {error && <Alert variant="danger" className="mb-3">{error}</Alert>}

        {showForm && (
          <div className="space-y-3 mb-4 p-3 rounded-lg bg-[var(--bg-secondary)]">
            <Field label="شماره‌های سریال (هر کدام در یک خط یا با کاما)">
              <textarea value={numbers} onChange={(e) => setNumbers(e.target.value)} dir="ltr" rows={4} className={inputCls + ' font-mono'} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="انبار">
                <select value={warehouseId} onChange={(e) => setWarehouseId(e.target.value)} className={inputCls}>
                  {warehouses.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
                </select>
              </Field>
              <Field label="بهای واحد"><input type="number" value={cost} onChange={(e) => setCost(e.target.value)} dir="ltr" className={inputCls} /></Field>
            </div>
            <div className="flex gap-2">
              <Button variant="primary" size="sm" onClick={create} loading={pending}>ثبت سریال‌ها</Button>
              <Button variant="ghost" size="sm" onClick={() => setShowForm(false)}>انصراف</Button>
            </div>
          </div>
        )}

        {serials.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)] text-center py-4">هنوز سریالی ثبت نشده است</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-[var(--text-muted)]">
                <tr>
                  <th className="px-2 py-1 text-start">شماره سریال</th>
                  <th className="px-2 py-1 text-center">وضعیت</th>
                  <th className="px-2 py-1 text-end">اقدام</th>
                </tr>
              </thead>
              <tbody>
                {serials.map((s) => {
                  const st = SERIAL_STATUS[s.status];
                  return (
                    <tr key={s.id} className="border-t border-[var(--border-primary)]">
                      <td className="px-2 py-1.5 font-mono" dir="ltr">{s.serial_number}</td>
                      <td className="px-2 py-1.5 text-center"><Badge variant={st.variant} size="sm">{st.label}</Badge></td>
                      <td className="px-2 py-1.5 text-end">
                        {s.status === 'in_stock' && (
                          <Button variant="ghost" size="sm" onClick={() => changeStatus(s.id, 'defective')}>علامت معیوب</Button>
                        )}
                        {s.status === 'defective' && (
                          <Button variant="ghost" size="sm" onClick={() => changeStatus(s.id, 'in_stock')}>بازگشت به موجود</Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const inputCls = 'w-full px-3 py-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm';

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="text-xs mb-1 block text-[var(--text-muted)]">{label}</label>
      {children}
    </div>
  );
}
