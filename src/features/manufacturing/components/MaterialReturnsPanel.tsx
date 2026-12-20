'use client';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';

// برگشت مواد از تولید: هر ردیف به ردیف حواله‌ی اصلی؛ انبار همان بهای خروج اصلی را بازمی‌گرداند (تولید بها را حدس نمی‌زند)
import { useCallback, useEffect, useState, useTransition } from 'react';
import { Plus, Undo2 } from 'lucide-react';
import { Badge, Button, Card, CardContent, Input } from '@/components/ui';
import { confirmAction } from '@/components/ui/ConfirmDialog';
import { formatDate, formatNumber, toFa } from '@/lib/utils';
import { createReturnAction, deleteReturnAction, listReturnsAction, returnOpAction, returnableAction } from '../actions';
import type { MaterialReturn, ReturnableItem } from '../types';

const STATUS: Record<MaterialReturn['status'], { label: string; variant: 'default' | 'success' | 'danger' }> = {
  draft: { label: 'پیش‌نویس', variant: 'default' }, posted: { label: 'ثبت‌شده', variant: 'success' }, cancelled: { label: 'لغو شده', variant: 'danger' },
};

export function MaterialReturnsPanel({ tenantId, orderId, canEdit, onChanged }: { tenantId: string; orderId: string; canEdit: boolean; onChanged: () => void }) {
  const { can } = usePermissions();
  const canCost = can('prd:cost:read');
  const [returns, setReturns] = useState<MaterialReturn[]>([]);
  const [returnable, setReturnable] = useState<ReturnableItem[] | null>(null);
  const [qty, setQty] = useState<Record<string, string>>({});
  const [serials, setSerials] = useState<Record<string, string[]>>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const load = useCallback(() => {
    listReturnsAction(tenantId, orderId).then((r) => r.status === 'success' && setReturns(r.data));
  }, [tenantId, orderId]);
  useEffect(load, [load]);
  const refresh = () => { load(); onChanged(); };

  const openForm = () => start(async () => {
    setError(null);
    const r = await returnableAction(tenantId, orderId);
    if (r.status === 'error') return setError(r.message);
    setReturnable(r.data);
    setQty({}); setSerials({});
  });
  const submit = () => start(async () => {
    if (!returnable) return;
    const picked = returnable.filter((it) => Number(qty[it.issue_item_id] || 0) > 0);
    if (picked.length === 0) return setError('مقدار برگشتی دست‌کم یک ردیف را وارد کنید');
    const over = picked.find((it) => Number(qty[it.issue_item_id]) > Number(it.remaining));
    if (over) return setError(`مقدار برگشتی «${over.product_name}» از مانده‌ی قابل برگشت بیشتر است`);
    // انبار برگشت: انبار حواله‌ی نخستین ردیف (مواد به همان انباری برمی‌گردد که از آن خارج شده)
    const r = await createReturnAction(tenantId, { production_order_id: orderId, warehouse_id: picked[0].warehouse_id,
      items: picked.map((it) => ({ issue_item_id: it.issue_item_id, quantity: qty[it.issue_item_id], serials: serials[it.issue_item_id] })) });
    if (r.status === 'error') return setError(r.message);
    setReturnable(null);
    refresh();
  });
  const op = (m: MaterialReturn, what: 'post' | 'cancel' | 'delete') => start(async () => {
    const q = what === 'post' ? `برگشت ${m.return_no} ثبت شود؟ مواد با بهای خروج اصلی به انبار برمی‌گردد.` : what === 'cancel' ? `برگشت ${m.return_no} ابطال شود؟` : 'این برگشت پیش‌نویس حذف شود؟';
    if (!await confirmAction(q)) return;
    setError(null);
    const r = what === 'delete' ? await deleteReturnAction(tenantId, m.id) : await returnOpAction(tenantId, m.id, what);
    if (r.status === 'error') return setError(r.message);
    refresh();
  });

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold flex items-center gap-2"><Undo2 size={16} /> برگشت مواد به انبار</h2>
          {canEdit && returnable === null && (
            <Button size="sm" variant="outline" iconStart={<Plus size={13} />} onClick={openForm} loading={pending}>برگشت جدید</Button>
          )}
        </div>
        {error && <p className="mb-2 text-sm text-[var(--text-danger)]">{error}</p>}
        {returnable !== null && (
          <div className="mb-3 rounded-md border border-[var(--border-secondary)] bg-[var(--bg-secondary)] p-4 space-y-3">
            <p className="text-xs text-[var(--text-tertiary)]">مواد مصرف‌نشده با همان بهای خروج اصلی (تعیین‌شده توسط انبار) برمی‌گردد.</p>
            {returnable.length === 0 ? (
              <p className="text-sm text-[var(--text-tertiary)]">ردیف قابل برگشتی نیست (حواله‌ی ثبت‌شده‌ای با مانده ندارد).</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-xs text-[var(--text-tertiary)]">
                  <tr><th className="text-right font-medium pb-2">ماده</th><th className="text-right font-medium pb-2">حواله</th>
                    <th className="text-end font-medium pb-2">مصرف / برگشته</th>{canCost && <th className="text-end font-medium pb-2">فی خروج</th>}
                    <th className="text-end font-medium pb-2 w-32">مقدار برگشتی</th></tr>
                </thead>
                <tbody>
                  {returnable.map((it) => (
                    <tr key={it.issue_item_id} className="border-t border-[var(--border-secondary)]">
                      <td className="py-2"><div className="font-medium">{it.product_name}</div><div className="text-xs text-[var(--text-tertiary)]">{it.product_code}</div></td>
                      <td className="py-2 font-mono text-xs">{it.issue_no}</td>
                      <td className="py-2 text-end tabular-nums">{formatNumber(it.issued)} / {formatNumber(it.returned)}</td>
                      {canCost && <td className="py-2 text-end tabular-nums">{formatNumber(it.unit_cost)}</td>}
                      <td className="py-2">{(it.serials || []).length > 0 && <div className="space-y-1 mb-2">{it.serials!.map((sn) => <label key={sn} className="flex gap-1 items-center text-xs"><input type="checkbox" checked={(serials[it.issue_item_id] || []).includes(sn)} onChange={(e) => setSerials((old) => ({ ...old, [it.issue_item_id]: e.target.checked ? [...(old[it.issue_item_id] || []), sn] : (old[it.issue_item_id] || []).filter((v) => v !== sn) }))} />{sn}</label>)}</div>}<Input type="number" dir="ltr" min={0} max={Number(it.remaining)} step="0.0001" placeholder={toFa(it.remaining)}
                        value={qty[it.issue_item_id] ?? ''} onChange={(e) => setQty((q) => ({ ...q, [it.issue_item_id]: e.target.value }))} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="flex gap-2">
              {returnable.length > 0 && <Button size="sm" onClick={submit} loading={pending}>ایجاد پیش‌نویس برگشت</Button>}
              <Button size="sm" variant="ghost" onClick={() => setReturnable(null)}>انصراف</Button>
            </div>
          </div>
        )}
        {returns.length === 0 ? (
          <p className="text-sm text-[var(--text-tertiary)] text-center py-4">برگشتی ثبت نشده است</p>
        ) : (
          <div className="space-y-2">
            {returns.map((m) => (
              <div key={m.id} className="rounded-md border border-[var(--border-secondary)] p-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs">{m.return_no}</span>
                    <Badge variant={STATUS[m.status].variant} size="sm">{STATUS[m.status].label}</Badge>
                    <span className="text-xs text-[var(--text-tertiary)]">{formatDate(m.return_date)} — {m.warehouse_name}</span>
                    {m.inventory_number != null && <span className="text-xs text-[var(--text-tertiary)]">سند انبار {toFa(m.inventory_number)}</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    {canCost && <span className="text-sm tabular-nums">{m.status === 'draft' ? 'بها پس از ثبت' : `${formatNumber(m.total_cost)} ریال`}</span>}
                    {canEdit && m.status === 'draft' && <>
                      <Button disabled={!can('prd:issue:post')} size="sm" onClick={() => op(m, 'post')} loading={pending}>ثبت</Button>
                      <Button size="sm" variant="ghost" onClick={() => op(m, 'delete')} loading={pending}>حذف</Button>
                    </>}
                    {canEdit && can('prd:issue:post') && m.status === 'posted' && <Button size="sm" variant="ghost" onClick={() => op(m, 'cancel')} loading={pending}>ابطال</Button>}
                  </div>
                </div>
                <div className="mt-2 pt-2 border-t border-[var(--border-secondary)] text-xs text-[var(--text-tertiary)]">
                  {m.items.map((it) => <span key={it.id} className="me-3">{it.product_name}: {formatNumber(it.quantity)} (از {it.issue_no})</span>)}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
