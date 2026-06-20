'use client';

import { useState, useTransition } from 'react';
import { Card, CardContent, Button, Alert, Badge, Input } from '@/components/ui';
import { Layers, ChevronLeft, Boxes } from 'lucide-react';
import { explodeBOMAction } from '@/features/manufacturing/actions';
import { formatNumber, toFa } from '@/lib/utils';
import type { ExplodedBOM, ExplodedNode } from '@/features/manufacturing/types';

type Props = { tenantId: string; bomId: string };

export function BOMExplodeViewer({ tenantId, bomId }: Props) {
  const [quantity, setQuantity] = useState('1');
  const [result, setResult] = useState<ExplodedBOM | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run() {
    setError(null);
    startTransition(async () => {
      const r = await explodeBOMAction(tenantId, bomId, quantity.trim() || '1');
      if (r.status === 'error') setError(r.message);
      else setResult(r.data);
    });
  }

  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h2 className="font-semibold flex items-center gap-2">
            <Layers size={16} /> ساختار چندسطحی فرمول
          </h2>
          <div className="flex items-end gap-2">
            <div>
              <label className="text-xs mb-1 block text-[var(--text-muted)]">مقدار تولید</label>
              <Input type="number" value={quantity} onChange={(e) => setQuantity(e.target.value)} dir="ltr" className="max-w-[120px]" />
            </div>
            <Button variant="primary" size="sm" onClick={run} loading={pending} iconStart={<Boxes size={14} />}>
              محاسبه نیازمندی‌ها
            </Button>
          </div>
        </div>

        <p className="text-sm text-[var(--text-muted)] mb-4">
          اجزای نیمه‌ساخته به‌صورت بازگشتی باز می‌شوند تا کل مواد خام موردنیاز محاسبه شود
        </p>

        {error && <Alert variant="danger" className="mb-3">{error}</Alert>}

        {result && (
          <div className="space-y-5">
            {result.max_depth > 1 && (
              <Badge variant="info" size="sm">فرمول {toFa(result.max_depth)} سطحی</Badge>
            )}

            {/* درخت چندسطحی */}
            <div>
              <h3 className="text-sm font-medium mb-2 text-[var(--text-secondary)]">درخت اجزا</h3>
              <div className="rounded-lg border border-[var(--border-primary)] p-3">
                <TreeNodes nodes={result.tree} />
              </div>
            </div>

            {/* فهرست تجمیعی مواد خام */}
            <div>
              <h3 className="text-sm font-medium mb-2 text-[var(--text-secondary)]">
                مواد خام موردنیاز (تجمیعی)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-xs text-[var(--text-muted)]">
                    <tr className="border-b border-[var(--border-primary)]">
                      <th className="px-2 py-1.5 text-start">کد</th>
                      <th className="px-2 py-1.5 text-start">نام کالا</th>
                      <th className="px-2 py-1.5 text-end">مقدار کل</th>
                      <th className="px-2 py-1.5 text-start">واحد</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.raw_materials.map((raw) => (
                      <tr key={raw.product_id} className="border-b border-[var(--border-primary)]">
                        <td className="px-2 py-1.5 tabular-nums text-xs">{raw.product_code}</td>
                        <td className="px-2 py-1.5">{raw.product_name}</td>
                        <td className="px-2 py-1.5 text-end tabular-nums font-medium">{formatNumber(raw.total_quantity)}</td>
                        <td className="px-2 py-1.5 text-[var(--text-muted)]">{raw.unit}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function TreeNodes({ nodes }: { nodes: ExplodedNode[] }) {
  return (
    <ul className="space-y-1">
      {nodes.map((n, i) => (
        <li key={`${n.product_id}-${i}`}>
          <div className="flex items-center gap-2 py-0.5" style={{ paddingInlineStart: `${(n.level - 1) * 20}px` }}>
            {n.level > 1 && <ChevronLeft size={12} className="text-[var(--text-muted)] shrink-0" />}
            {n.is_manufactured ? (
              <Badge variant="warning" size="sm">نیمه‌ساخته</Badge>
            ) : (
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)] shrink-0" />
            )}
            <span className="text-xs tabular-nums text-[var(--text-muted)]">{n.product_code}</span>
            <span className="text-sm">{n.product_name}</span>
            <span className="text-sm tabular-nums font-medium ms-auto">
              {formatNumber(n.quantity)} {n.unit}
            </span>
          </div>
          {n.children && n.children.length > 0 && <TreeNodes nodes={n.children} />}
        </li>
      ))}
    </ul>
  );
}
