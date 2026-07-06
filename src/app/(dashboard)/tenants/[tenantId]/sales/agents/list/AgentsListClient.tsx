'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useMemo, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Plus, Search, Edit, Trash2, Award, Key, MapPin, CheckCircle2 } from 'lucide-react';
import { Badge, Button, Card, CardContent, Input, Alert } from '@/components/ui';
import { listAgentsAction, deleteAgentAction } from '@/features/agents/actions';
import { AGENT_TYPE_LABELS, AGENT_TYPE_BADGES } from '@/features/agents/helpers';
import { formatNumber, toFa, cn } from '@/lib/utils';
import type { SalesAgent, AgentType } from '@/types/api';

type Props = {
  tenantId: string;
  initialAgents: SalesAgent[];
};

export function AgentsListClient({ tenantId, initialAgents }: Props) {
  const router = useRouter();
  const [agents, setAgents] = useState(initialAgents);
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<AgentType | ''>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('active');
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    let arr = agents;
    if (typeFilter) arr = arr.filter((a) => a.agent_type === typeFilter);
    if (statusFilter !== 'all') arr = arr.filter((a) => a.status === statusFilter);
    if (query) {
      const q = query.toLowerCase();
      arr = arr.filter((a) =>
        a.full_name.toLowerCase().includes(q)
        || a.code.toLowerCase().includes(q)
        || a.phone?.includes(q),
      );
    }
    return arr;
  }, [agents, query, typeFilter, statusFilter]);

  const refresh = () => {
    startTransition(async () => {
      const r = await listAgentsAction(tenantId, { only_active: false });
      if (r.status === 'success') setAgents(r.data);
    });
  };

  const handleDelete = async (a: SalesAgent) => {
    if (!await confirmAction(`حذف ویزیتور "${a.full_name}"؟ این عملیات قابل بازگشت نیست. اگر کمیسیون ثبت شده باشد، نمی‌توان حذف کرد. می‌توانید آن را غیرفعال کنید.`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteAgentAction(tenantId, a.id);
      if (r.status === 'success') {
        setAgents((cur) => cur.filter((x) => x.id !== a.id));
      } else {
        setError(r.message);
      }
    });
  };

  const counts = useMemo(() => {
    const c = { sales_rep: 0, visitor: 0, marketer: 0 };
    for (const a of agents) {
      if (a.status === 'active') c[a.agent_type as keyof typeof c]++;
    }
    return c;
  }, [agents]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-xl font-bold">
            ویزیتورها و فروشندگان
          </h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-0.5">
            مجموعاً <strong>{toFa(filtered.length)}</strong> از <strong>{toFa(agents.length)}</strong>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/sales/agents/new`}>
            <Button variant="primary" iconStart={<Plus size={14} />}>
              ویزیتور جدید
            </Button>
          </Link>
        </div>
      </div>

      {/* Type filter chips */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {([['', 'همه'], ['sales_rep', 'فروشنده'], ['visitor', 'ویزیتور'], ['marketer', 'بازاریاب']] as const).map(([k, lbl]) => {
          const active = typeFilter === k;
          const count = k === '' ? agents.length : counts[k as keyof typeof counts];
          return (
            <button
              key={k || 'all'}
              onClick={() => setTypeFilter(k as AgentType | '')}
              className={cn(
                'relative p-3 pe-9 rounded-md border-2 text-sm transition-all',
                active
                  ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] font-semibold shadow-sm'
                  : 'border-[var(--border-primary)] hover:border-[var(--color-brand-300)] hover:bg-[var(--bg-secondary)]',
              )}
            >
              {active && <CheckCircle2 size={16} className="absolute end-2.5 top-3 text-[var(--color-brand-500)]" aria-hidden="true" />}
              <div>{lbl}</div>
              <div className="text-xs text-[var(--text-tertiary)] mt-0.5 tabular-nums">{toFa(count)}</div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={14} className="absolute top-1/2 -translate-y-1/2 right-3 text-[var(--text-tertiary)]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو بر اساس نام، کد، تلفن..."
            className="ps-3 pe-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
          className="h-10 px-3 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm"
        >
          <option value="active">فقط فعال‌ها</option>
          <option value="inactive">فقط غیرفعال‌ها</option>
          <option value="all">همه</option>
        </select>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}

      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-tertiary)]">
              {agents.length === 0
                ? 'هیچ ویزیتوری ثبت نشده است. روی "ویزیتور جدید" کلیک کنید.'
                : 'با این فیلترها، ویزیتوری یافت نشد.'}
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[var(--bg-secondary)] text-xs text-[var(--text-tertiary)]">
                <tr>
                  <th className="p-3 text-start">نام</th>
                  <th className="p-3 text-start">کد</th>
                  <th className="p-3 text-start">نوع</th>
                  <th className="p-3 text-start">تماس</th>
                  <th className="p-3 text-start">کمیسیون پیش‌فرض</th>
                  <th className="p-3 text-start">وضعیت</th>
                  <th className="p-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((a) => (
                  <tr key={a.id} className="border-t border-[var(--border-primary)] hover:bg-[var(--bg-secondary)]/30">
                    <td className="p-3">
                      <Link
                        href={`/tenants/${tenantId}/sales/agents/${a.id}/edit`}
                        className="font-medium hover:underline"
                      >
                        {a.full_name}
                      </Link>
                      {a.territory && (
                        <div className="text-xs text-[var(--text-tertiary)] mt-0.5">منطقه: {a.territory}</div>
                      )}
                    </td>
                    <td className="p-3 tabular-nums text-xs" dir="ltr">{a.code}</td>
                    <td className="p-3">
                      <Badge variant={AGENT_TYPE_BADGES[a.agent_type]} size="sm">
                        {AGENT_TYPE_LABELS[a.agent_type]}
                      </Badge>
                      {a.agent_type === 'visitor' && a.can_issue_invoices && (
                        <div className="text-xs text-[var(--success)] mt-0.5">✓ صدور فاکتور</div>
                      )}
                    </td>
                    <td className="p-3 text-xs">
                      {a.phone && <div className="tabular-nums" dir="ltr">{a.phone}</div>}
                      {a.email && <div className="text-[var(--text-tertiary)]" dir="ltr">{a.email}</div>}
                    </td>
                    <td className="p-3 text-xs">
                      {a.default_commission_type === 'percentage' && a.default_commission_rate && (
                        <span className="tabular-nums">{toFa(a.default_commission_rate)}%</span>
                      )}
                      {a.default_commission_type === 'fixed' && a.default_fixed_per_invoice && (
                        <span className="tabular-nums">{formatNumber(a.default_fixed_per_invoice)} ریال ثابت</span>
                      )}
                      {a.default_commission_type === 'mixed' && (
                        <span className="text-[var(--text-secondary)]">ترکیبی</span>
                      )}
                      {!a.default_commission_type && (
                        <span className="text-[var(--text-tertiary)]">تنظیم نشده</span>
                      )}
                    </td>
                    <td className="p-3">
                      <Badge variant={a.status === 'active' ? 'success' : 'default'} size="sm">
                        {a.status === 'active' ? 'فعال' : 'غیرفعال'}
                      </Badge>
                    </td>
                    <td className="p-3 text-end">
                      <div className="flex items-center justify-end gap-1">
                        <Link href={`/tenants/${tenantId}/sales/agents/${a.id}/rules`}>
                          <Button variant="ghost" size="sm" iconStart={<Award size={12} />}>
                            قواعد
                          </Button>
                        </Link>
                        {a.agent_type !== 'marketer' && (
                          <Link href={`/tenants/${tenantId}/sales/agents/${a.id}/credentials`}>
                            <Button variant="ghost" size="sm" iconStart={<Key size={12} />}>
                              ورود PWA
                            </Button>
                          </Link>
                        )}
                        {a.agent_type !== 'marketer' && (
                          <Link href={`/tenants/${tenantId}/sales/agents/${a.id}/visits-map`}>
                            <Button variant="ghost" size="sm" iconStart={<MapPin size={12} />}>
                              نقشه ویزیت
                            </Button>
                          </Link>
                        )}
                        <Link href={`/tenants/${tenantId}/sales/agents/${a.id}/edit`}>
                          <Button variant="ghost" size="sm" iconStart={<Edit size={12} />}>
                            ویرایش
                          </Button>
                        </Link>
                        <Button
                          variant="ghost"
                          size="sm"
                          iconStart={<Trash2 size={12} />}
                          onClick={() => handleDelete(a)}
                          disabled={pending}
                        >
                          حذف
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
