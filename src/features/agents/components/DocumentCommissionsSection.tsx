'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Award, ExternalLink } from 'lucide-react';
import { Badge, Card, CardContent } from '@/components/ui';
import { listCommissionsByDocAction } from '@/features/agents/actions';
import {
  COMMISSION_STATUS_LABELS, COMMISSION_STATUS_BADGES,
  COMMISSION_BASE_LABELS,
  AGENT_TYPE_LABELS, AGENT_TYPE_BADGES,
} from '@/features/agents/helpers';
import { formatNumber, toFa } from '@/lib/utils';
import type { Commission, AgentType } from '@/types/api';

type Props = {
  tenantId: string;
  docId: string;
};

export function DocumentCommissionsSection({ tenantId, docId }: Props) {
  const [list, setList] = useState<Commission[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const r = await listCommissionsByDocAction(tenantId, docId);
      if (cancelled) return;
      if (r.status === 'success') setList(r.data);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, [tenantId, docId]);

  if (loading || list.length === 0) return null;

  const totalAmount = list.reduce((s, c) => s + (Number(c.calculated_amount) || 0), 0);

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Award size={14} />
            کمیسیون‌های مرتبط با این فاکتور
            <Badge variant="default" size="sm">{toFa(list.length)}</Badge>
          </h3>
          <div className="text-xs">
            <span className="text-[var(--text-tertiary)]">جمع: </span>
            <span className="font-bold tabular-nums">{formatNumber(totalAmount)} ریال</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
              <tr>
                <th className="p-2 text-start">agent</th>
                <th className="p-2 text-start">پایه</th>
                <th className="p-2 text-end">سهم</th>
                <th className="p-2 text-end">مبلغ کمیسیون</th>
                <th className="p-2 text-start">وضعیت</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id} className="border-t border-[var(--border-primary)]">
                  <td className="p-2">
                    <div className="text-sm font-medium">{c.agent_name_snapshot}</div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">
                        {c.agent_code_snapshot}
                      </span>
                      <Badge
                        variant={AGENT_TYPE_BADGES[c.agent_type_snapshot as AgentType] ?? 'default'}
                        size="sm"
                      >
                        {AGENT_TYPE_LABELS[c.agent_type_snapshot as AgentType] ?? c.agent_type_snapshot}
                      </Badge>
                    </div>
                  </td>
                  <td className="p-2 text-xs">
                    <Badge
                      variant={c.base === 'collected' ? 'warning' : c.base === 'gross' ? 'info' : 'default'}
                      size="sm"
                    >
                      {COMMISSION_BASE_LABELS[c.base] ?? c.base}
                    </Badge>
                  </td>
                  <td className="p-2 text-end tabular-nums text-xs">
                    {toFa(c.share_percent)}%
                  </td>
                  <td className="p-2 text-end tabular-nums font-medium">
                    {formatNumber(c.calculated_amount)}
                  </td>
                  <td className="p-2">
                    <Badge variant={COMMISSION_STATUS_BADGES[c.status]} size="sm">
                      {COMMISSION_STATUS_LABELS[c.status]}
                    </Badge>
                  </td>
                  <td className="p-2">
                    <Link
                      href={`/tenants/${tenantId}/sales/commissions`}
                      className="text-xs text-[var(--text-tertiary)] hover:text-[var(--text-primary)] flex items-center gap-1"
                    >
                      مدیریت
                      <ExternalLink size={10} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
