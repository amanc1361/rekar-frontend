'use client';
import { useEffect, useRef, useState } from 'react';
import { Button, Input } from '@/components/ui';
import { usePermission } from '@/features/rbac/hooks/PermissionsContext';
import {
  createProductAction,
  listUnitsAction,
  nextProductCodeAction,
} from '@/features/inventory/catalog/actions';
import type { CatalogUnit } from '@/features/inventory/catalog/types';
import { searchInvoiceGoodsAction } from './actions';
import type { GoodsItem } from './types';

const normalize = (s: string) =>
  s
    .normalize('NFKC')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\s\u200c]+/g, ' ')
    .trim();

export function ImportGoodsPicker({
  tenantId,
  name,
  goods,
  defaultVatRate,
  onPick,
  onSaving,
}: {
  tenantId: string;
  name: string;
  goods?: GoodsItem;
  defaultVatRate: string;
  onSaving: (saving: boolean) => void;
  onPick: (goods: GoodsItem | undefined) => void;
}) {
  const canCreate = usePermission('inv:product:create');
  const [attempt, setAttempt] = useState(0);
  const [matches, setMatches] = useState<GoodsItem[]>([]);
  const [ready, setReady] = useState(''),
    [error, setError] = useState('');
  const [creating, setCreating] = useState(false),
    [busy, setBusy] = useState(false);
  const [units, setUnits] = useState<CatalogUnit[]>([]),
    [unitId, setUnitId] = useState(''),
    [code, setCode] = useState('');
  const currentName = useRef(name);
  currentName.current = name;
  const lock = useRef(false);
  useEffect(() => {
    let live = true;
    setError('');
    setReady('');
    setCreating(false);
    setMatches([]);
    if (!name.trim() || goods) return;
    const timer = setTimeout(async () => {
      try {
        const full = normalize(name),
          tokens = full.split(' ');
        const queries = [...new Set([full, tokens.slice(0, 2).join(' '), tokens[0]])];
        for (const query of queries) {
          const result = await searchInvoiceGoodsAction('purchase', tenantId, query);
          if (!live) return;
          if (result.status === 'error') {
            setError(result.message);
            return;
          }
          if (result.data.length) {
            setMatches(result.data);
            break;
          }
        }
        if (live) setReady(name);
      } catch {
        if (live) setError('جست‌وجوی کالا کامل نشد.');
      }
    }, 350);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [tenantId, name, goods, attempt]);
  async function startCreate() {
    setError('');
    setBusy(true);
    try {
      const [result, nextCode] = await Promise.all([
        listUnitsAction(tenantId),
        nextProductCodeAction(tenantId),
      ]);
      if (currentName.current !== name) return;
      if (result.status === 'error') {
        setError(result.message);
        return;
      }
      setUnits(result.data.filter((u) => u.is_active));
      setUnitId('');
      setCode(nextCode);
      setCreating(true);
    } catch {
      setError('دریافت واحدهای کالا کامل نشد.');
    } finally {
      setBusy(false);
    }
  }
  async function create() {
    if (lock.current) return;
    const unit = units.find((u) => u.id === unitId);
    if (!unit || !code.trim()) {
      setError('کد کالا و واحد اصلی را وارد کنید.');
      return;
    }
    lock.current = true;
    onSaving(true);
    setBusy(true);
    setError('');
    try {
      const check = await searchInvoiceGoodsAction('purchase', tenantId, name);
      if (check.status === 'error') {
        setError(check.message);
        return;
      }
      if (check.data.some((g) => normalize(g.name) === normalize(name))) {
        setMatches(check.data);
        setCreating(false);
        setError('کالایی با همین نام موجود است؛ آن را از فهرست انتخاب کنید.');
        return;
      }
      const result = await createProductAction(tenantId, {
        name: name.trim(),
        code: code.trim(),
        base_unit_id: unit.id,
        description: '',
        category_id: null,
        product_type: 'goods',
        structure_type: 'simple',
        tracking_type: 'none',
        reorder_point: '0',
        tax_profile_id: null,
        is_active: true,
        units: [],
        parametric: null,
        sku: null,
        barcodes: [],
        prices: [],
        attribute_ids: [],
        variants: [],
        specification_definitions: [],
        specification_values: {},
      });
      if (result.status === 'error') {
        setError(result.message);
        return;
      }
      const product = result.data,
        variant = product.variants.find((v) => v.is_default && v.is_active);
      setCreating(false);
      if (!variant) {
        setError('کالا ثبت شد؛ آن را با کد ' + product.code + ' جست‌وجو کنید.');
        return;
      }
      if (currentName.current === name)
        onPick({
          variant_id: variant.id,
          name: product.name,
          code: product.code,
          tracking_type: 'none',
          base_unit_id: unit.id,
          units: [{ id: unit.id, name: unit.name, factor: '1', group: unit.group }],
          vat_rate: defaultVatRate,
          default_price: '0',
          stock: '0',
          total_stock: '0',
        });
    } catch {
      setError('پاسخ ثبت دریافت نشد. پیش از تلاش دوباره، نام کالا جست‌وجو می‌شود.');
    } finally {
      onSaving(false);
      lock.current = false;
      setBusy(false);
    }
  }
  if (!name.trim()) return null;
  if (goods)
    return (
      <div className="flex items-center gap-2 text-sm">
        <b>
          {goods.name} · {goods.code}
        </b>
        <Button type="button" variant="ghost" onClick={() => onPick(undefined)}>
          تغییر کالای انتخابی
        </Button>
      </div>
    );
  return (
    <div className="space-y-2 text-sm">
      {!ready && !error && <span role="status">جست‌وجوی «{name}» در انبار…</span>}
      {ready === name && (
        <>
          <label>
            کالای متناظر در انبار{' '}
            <select
              value=""
              onChange={(e) => {
                const g = matches.find((x) => x.variant_id === e.target.value);
                if (g) onPick(g);
              }}
            >
              <option value="">
                {matches.length ? 'انتخاب از کالاهای پیدا‌شده' : 'کالای مشابه پیدا نشد'}
              </option>
              {matches.map((g) => (
                <option key={g.variant_id} value={g.variant_id} disabled={g.tracking_type !== 'none'}>
                  {g.name} · {g.code}
                </option>
              ))}
            </select>
          </label>
          {canCreate && !creating && !matches.some((g) => normalize(g.name) === normalize(name)) && (
            <Button type="button" variant="secondary" disabled={busy} onClick={startCreate}>
              تعریف همین کالا
            </Button>
          )}
        </>
      )}
      {creating && (
        <div className="flex flex-wrap items-end gap-2">
          <label>
            کد کالا
            <Input value={code} disabled={busy} onChange={(e) => setCode(e.target.value)} />
          </label>
          <label>
            واحد اصلی{' '}
            <select value={unitId} disabled={busy} onChange={(e) => setUnitId(e.target.value)}>
              <option value="">انتخاب واحد</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <Button type="button" disabled={busy} onClick={create}>
            ثبت «{name}» در انبار و انتخاب
          </Button>
        </div>
      )}
      {error && (
        <p role="alert">
          {error}{' '}
          {!ready && (
            <Button type="button" variant="ghost" onClick={() => setAttempt((n) => n + 1)}>
              جست‌وجوی دوباره
            </Button>
          )}
        </p>
      )}
    </div>
  );
}
