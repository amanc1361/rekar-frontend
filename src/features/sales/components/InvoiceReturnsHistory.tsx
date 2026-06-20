'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { RotateCcw, ExternalLink } from 'lucide-react';
import { Alert, Badge, Card, CardContent } from '@/components/ui';
import { listReturnsForInvoiceAction } from '@/features/sales/actions';
import { formatNumber, toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import { SalesStatusBadge } from './SalesStatusBadge';
import type { SalesDocument } from '@/types/api';

type Props = {
  tenantId: string;
  invoiceId: string;
};

export function InvoiceReturnsHistory({ tenantId, invoiceId }: Props) {
  const [returns, setReturns] = useState<SalesDocument[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const r = await listReturnsForInvoiceAction(tenantId, invoiceId);
      if (cancelled) return;
      if (r.status === 'success') setReturns(r.data);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [tenantId, invoiceId]);

  if (loading || returns.length === 0) return null;

  const totalReturned = returns
    .filter((r) => r.status !== 'voided')
    .reduce((s, r) => s + Number(r.total_amount), 0);

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <RotateCcw size={14} />
            تاریخچه برگشت‌ها
            <Badge variant="default" size="sm">{toFa(returns.length)}</Badge>
          </h3>
          {totalReturned > 0 && (
            <div className="text-xs">
              <span className="text-[var(--text-tertiary)]">جمع برگشتی: </span>
              <span className="font-bold tabular-nums">{formatNumber(totalReturned)} ریال</span>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          {returns.map((r) => (
            <Link
              key={r.id}
              href={`/tenants/${tenantId}/sales/documents/${r.id}`}
              className="flex items-center gap-3 p-2 rounded-md hover:bg-[var(--bg-secondary)]/40 transition-colors text-sm"
            >
              <div className="p-1.5 rounded bg-[var(--warning-bg,#fef3c7)] text-[var(--warning,#92400e)]">
                <RotateCcw size={11} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-xs">
                    برگشت #{toFa(r.document_number)}
                  </span>
                  <SalesStatusBadge status={r.status} />
                </div>
                <div className="flex items-center gap-3 mt-0.5 text-xs text-[var(--text-tertiary)]">
                  <span>{formatIsoJalali(r.document_date)}</span>
                  {r.description && (
                    <span className="truncate max-w-md">— {r.description}</span>
                  )}
                </div>
              </div>
              <span className="text-xs tabular-nums font-medium">
                {formatNumber(r.total_amount)}
              </span>
              <ExternalLink size={11} className="text-[var(--text-tertiary)]" />
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
