'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Link2, Unlink, CheckCircle2 } from 'lucide-react';
import { PageBackLink } from '@/components/layout';
import { Card, CardContent, Button, Badge, Alert } from '@/components/ui';
import { usePermissions } from '@/features/rbac/hooks/PermissionsContext';
import {
  matchStatementLineAction, unmatchStatementLineAction,
  deleteStatementAction,
} from '@/features/treasury/actions';
import { formatNumber } from '@/lib/utils';
import { treasuryDirectionLabel } from '@/features/treasury/helpers';
import type { BankStatement, MatchSuggestion, TreasuryTransaction } from '@/types/api';

type Props = {
  tenantId: string;
  statement: BankStatement;
  suggestions: MatchSuggestion[];
};

export function StatementDetailClient({ tenantId, statement, suggestions }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const perms = usePermissions();
  const canMatch = perms.can('treasury:reconcile:match');
  const canDelete = perms.can('treasury:reconcile:create');

  const sugMap = new Map<string, TreasuryTransaction[]>();
  for (const s of suggestions) sugMap.set(s.line_id, s.transactions);

  const matchedCount = statement.lines.filter((l) => l.is_matched).length;
  const totalCount = statement.lines.length;

  function onMatch(lineId: string, txId: string) {
    setError(null);
    startTransition(async () => {
      const r = await matchStatementLineAction(tenantId, lineId, txId);
      if (r.status === 'error') setError(r.message);
      else router.refresh();
    });
  }

  function onUnmatch(lineId: string) {
    setError(null);
    startTransition(async () => {
      const r = await unmatchStatementLineAction(tenantId, lineId);
      if (r.status === 'error') setError(r.message);
      else router.refresh();
    });
  }

  async function onDelete() {
    if (!await confirmAction('این صورتحساب و تمام ردیف‌های آن حذف می‌شود. ادامه می‌دهید؟')) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteStatementAction(tenantId, statement.id);
      if (r.status === 'error') setError(r.message);
      else router.push(`/tenants/${tenantId}/treasury/reconciliation`);
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <PageBackLink href={`/tenants/${tenantId}/treasury/reconciliation`}>
            ← بازگشت
          </PageBackLink>
          <h1 className="text-2xl font-bold">صورتحساب بانکی</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            از {statement.period_start} تا {statement.period_end}
          </p>
        </div>
        {canDelete && (
          <Button variant="outline" onClick={onDelete} loading={pending}>حذف صورتحساب</Button>
        )}
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-muted)]">مانده ابتدای دوره</p>
            <p className="text-lg font-bold font-mono mt-1" dir="ltr">
              {formatNumber(Number(statement.opening_balance))}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-muted)]">مانده پایان دوره</p>
            <p className="text-lg font-bold font-mono mt-1" dir="ltr">
              {formatNumber(Number(statement.closing_balance))}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-muted)]">تعداد ردیف</p>
            <p className="text-lg font-bold mt-1">{totalCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-[var(--text-muted)]">تطبیق‌شده</p>
            <p className="text-lg font-bold mt-1">
              <span className="text-[var(--brand-success)]">{matchedCount}</span>
              <span className="text-[var(--text-muted)]"> / {totalCount}</span>
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-5">
          <h2 className="font-semibold mb-3">ردیف‌های صورتحساب</h2>
          <div className="space-y-2">
            {statement.lines.map((line) => {
              const isCredit = Number(line.credit) > 0;
              const amount = isCredit ? Number(line.credit) : Number(line.debit);
              const sug = sugMap.get(line.id) ?? [];

              return (
                <div
                  key={line.id}
                  className={`p-3 rounded-md border ${
                    line.is_matched
                      ? 'border-[var(--brand-success)] bg-[var(--bg-secondary)]'
                      : 'border-[var(--border-primary)]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap text-sm">
                        <span className="font-mono text-xs">{line.line_date}</span>
                        <Badge variant={isCredit ? 'success' : 'danger'} size="sm">
                          {isCredit ? 'واریز' : 'برداشت'}
                        </Badge>
                        {line.reference && (
                          <span className="text-xs text-[var(--text-muted)] font-mono" dir="ltr">
                            {line.reference}
                          </span>
                        )}
                        {line.is_matched && <CheckCircle2 size={14} className="text-[var(--brand-success)]" />}
                      </div>
                      <p className="text-sm mt-1">{line.description || '—'}</p>
                    </div>
                    <div className="text-left flex-shrink-0">
                      <p className="font-mono font-bold" dir="ltr">{formatNumber(amount)}</p>
                    </div>
                  </div>

                  {!line.is_matched && sug.length > 0 && canMatch && (
                    <div className="mt-3 pt-3 border-t border-[var(--border-secondary)]">
                      <p className="text-xs text-[var(--text-muted)] mb-2">پیشنهادات تطبیق:</p>
                      <div className="space-y-1">
                        {sug.map((tx) => (
                          <div
                            key={tx.id}
                            className="flex items-center justify-between p-2 rounded bg-[var(--bg-secondary)]"
                          >
                            <div className="flex-1 min-w-0 text-xs">
                              <div className="flex items-center gap-2">
                                <span className="font-mono">#{tx.transaction_number}</span>
                                <span>{tx.transaction_date}</span>
                                <span>{treasuryDirectionLabel(tx.direction)}</span>
                              </div>
                              {tx.description && (
                                <p className="text-[var(--text-muted)] truncate mt-0.5">{tx.description}</p>
                              )}
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              iconStart={<Link2 size={12} />}
                              onClick={() => onMatch(line.id, tx.id)}
                              loading={pending}
                            >
                              تطبیق
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {line.is_matched && canMatch && (
                    <div className="mt-2 flex justify-end">
                      <Button
                        size="sm"
                        variant="ghost"
                        iconStart={<Unlink size={12} />}
                        onClick={() => onUnmatch(line.id)}
                        loading={pending}
                      >
                        لغو تطبیق
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
