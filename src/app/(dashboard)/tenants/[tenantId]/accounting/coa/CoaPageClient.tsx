'use client';

import { useState, useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, CircleDot, Layers3, Search, Sparkles } from 'lucide-react';
import { AccountTree } from '@/features/accounting/components/AccountTree';
import { seedDefaultAccountsAction } from '@/features/accounting/actions';
import { Alert, Button, Input } from '@/components/ui';
import { toFa } from '@/lib/utils';
import type { AccountTreeNode, AccountType } from '@/types/api';

type Props = {
  tenantId: string;
  initialTree: AccountTreeNode[];
};

const MAIN_ACCOUNT_TYPES: { value: AccountType; label: string }[] = [
  { value: 'asset', label: 'دارایی' },
  { value: 'liability', label: 'بدهی' },
  { value: 'equity', label: 'حقوق صاحبان سهام' },
  { value: 'revenue', label: 'درآمد' },
  { value: 'expense', label: 'هزینه' },
];

/**
 * CoaPageClient — کلاینت side برای نقشه حساب
 *
 * ویژگی‌ها:
 *  - نمایش درخت از داده‌های اولیه (server-rendered)
 *  - دکمه "افزودن ۲۳۰ سرفصل استاندارد" اگر درخت خالی باشد
 *  - جستجو در درخت (سمت کلاینت، با filter on path)
 */
export function CoaPageClient({ tenantId, initialTree }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [accountType, setAccountType] = useState<AccountType | 'all'>('all');
  const [collapseSignal, setCollapseSignal] = useState(0);
  const newAccountHref = `/tenants/${tenantId}/accounting/coa/new`;

  const handleSeed = () => {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const result = await seedDefaultAccountsAction(tenantId);
      if (result.status === 'success') {
        setSuccess('۲۳۰ سرفصل استاندارد با موفقیت اضافه شد');
        router.refresh();
      } else {
        setError(result.message ?? 'خطا در افزودن سرفصل‌ها');
      }
    });
  };

  // فیلتر درخت بر اساس search
  const filterTree = (
    nodes: AccountTreeNode[],
    q: string,
    selectedType: AccountType | 'all'
  ): AccountTreeNode[] => {
    if (!q && selectedType === 'all') return nodes;
    const lq = q.toLowerCase();
    const result: AccountTreeNode[] = [];
    for (const n of nodes) {
      const filteredChildren = filterTree(n.children, q, selectedType);
      const matchesSearch = !q || n.name.toLowerCase().includes(lq) || n.code.includes(q);
      const matchesType = selectedType === 'all' || n.account_type === selectedType;
      const matches = matchesSearch && matchesType;
      if (matches || filteredChildren.length > 0) {
        result.push({ ...n, children: filteredChildren });
      }
    }
    return result;
  };

  const filtered = filterTree(initialTree, search, accountType);
  const totalAccounts = countAccounts(initialTree);
  const postableAccounts = countPostable(initialTree);
  const activeAccounts = countActive(initialTree);
  const filteredAccounts = countAccounts(filtered);
  const accountTypeCounts = countByAccountType(initialTree);

  if (initialTree.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[var(--border-secondary)] bg-[var(--bg-secondary)] px-6 py-16 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-secondary)] shadow-xs">
          <Sparkles size={24} />
        </div>
        <h3 className="mt-4 text-base font-semibold text-[var(--text-primary)]">
          هنوز سرفصلی تعریف نشده
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[var(--text-secondary)]">
          می‌توانید با یک کلیک، ۲۳۰ سرفصل استاندارد ایران (گروه ← کل ← معین ← تفصیلی) را اضافه کنید
          یا سرفصل‌های خود را تک‌تک بسازید.
        </p>

        {error && (
          <div className="mt-4 max-w-md mx-auto">
            <Alert variant="danger">{error}</Alert>
          </div>
        )}

        <div className="mt-6 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
          <Button
            variant="primary"
            iconStart={<Sparkles size={14} />}
            onClick={handleSeed}
            loading={pending}
          >
            افزودن ۲۳۰ سرفصل استاندارد
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push(newAccountHref)}
          >
            ساخت دستی
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {success && <Alert variant="success">{success}</Alert>}

      <div className="grid gap-3 sm:grid-cols-3">
        <SummaryItem
          icon={<Layers3 size={16} />}
          label="کل سرفصل‌ها"
          value={totalAccounts}
        />
        <SummaryItem
          icon={<CircleDot size={16} />}
          label="قابل ثبت"
          value={postableAccounts}
        />
        <SummaryItem
          icon={<CheckCircle2 size={16} />}
          label="فعال"
          value={activeAccounts}
        />
      </div>

      {/* راهنمای سطوح کدینگ استاندارد */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-secondary)] px-4 py-2.5 text-xs">
        <span className="font-bold text-[var(--text-primary)]">ساختار کدینگ:</span>
        <LevelChip label="گروه" sample="۱" desc="۱ رقم" />
        <ChevronLegend />
        <LevelChip label="کل" sample="۱۰" desc="۲ رقم" />
        <ChevronLegend />
        <LevelChip label="معین" sample="۱۰۱" desc="۳ رقم" />
        <ChevronLegend />
        <LevelChip label="تفصیلی" sample="۱۰۱۱" desc="۴ رقم — ثبت سند" />
        <ChevronLegend />
        <LevelChip label="شناور تفصیلی" desc="مشتری، پروژه و..." />
      </div>

      <div className="overflow-hidden rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-xs">
        <div className="space-y-3 border-b border-[var(--border-primary)] bg-[var(--bg-secondary)] p-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <Input
              iconStart={<Search size={16} />}
              placeholder="جستجو با کد یا نام..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              wrapperClassName="sm:max-w-md"
            />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-tertiary)]">
              <span className="shrink-0 text-xs text-[var(--text-tertiary)]">
                {search || accountType !== 'all'
                  ? `${toFa(filteredAccounts)} نتیجه`
                  : `${toFa(totalAccounts)} سرفصل کل`}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <CategorySticker
              label="همه"
              count={totalAccounts}
              selected={accountType === 'all'}
              onClick={() => setAccountType('all')}
            />
            {MAIN_ACCOUNT_TYPES.map((type) => (
              <CategorySticker
                key={type.value}
                label={type.label}
                count={accountTypeCounts[type.value] ?? 0}
                selected={accountType === type.value}
                onClick={() => setAccountType(type.value)}
              />
            ))}
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_auto] border-b border-[var(--border-primary)] bg-[var(--bg-tertiary)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)]">
          <button
            type="button"
            onClick={() => setCollapseSignal((value) => value + 1)}
            className="w-fit rounded-sm text-start transition-colors hover:text-[var(--text-primary)]"
          >
            کد و نام سرفصل
          </button>
          <span>نوع / وضعیت</span>
        </div>

        <div className="max-h-[68vh] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-tertiary)]">
              هیچ سرفصلی پیدا نشد
            </p>
          ) : (
            <AccountTree
              nodes={filtered}
              onSelect={(acc) => router.push(`/tenants/${tenantId}/accounting/coa/${acc.id}`)}
              collapseSignal={collapseSignal}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function CategorySticker({
  label,
  count,
  selected,
  onClick,
}: {
  label: string;
  count: number;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'inline-flex h-8 items-center gap-2 rounded-md border-2 px-3 text-xs font-medium transition-all',
        selected
          ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] shadow-sm'
          : 'border-[var(--border-primary)] bg-[var(--bg-primary)] text-[var(--text-secondary)] hover:border-[var(--color-brand-300)] hover:text-[var(--text-primary)]',
      ].join(' ')}
    >
      <span>{label}</span>
      <span
        className={[
          'rounded-sm px-1.5 py-0.5 font-mono text-[10px] tabular-nums',
          selected
            ? 'bg-[color-mix(in_oklch,var(--color-brand-500)_16%,var(--bg-elevated))] text-[var(--color-brand-600)]'
            : 'bg-[var(--bg-secondary)] text-[var(--text-tertiary)]',
        ].join(' ')}
      >
        {toFa(count)}
      </span>
    </button>
  );
}

function SummaryItem({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: number;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-[var(--border-primary)] bg-[var(--bg-primary)] p-4 shadow-xs">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[var(--bg-secondary)] text-[var(--text-secondary)]">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-xs text-[var(--text-tertiary)]">{label}</p>
        <p className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--text-primary)]">
          {toFa(value)}
        </p>
      </div>
    </div>
  );
}

function countAccounts(nodes: AccountTreeNode[]): number {
  let n = 0;
  for (const node of nodes) {
    n += 1 + countAccounts(node.children);
  }
  return n;
}

function countActive(nodes: AccountTreeNode[]): number {
  let n = 0;
  for (const node of nodes) {
    if (node.is_active) n += 1;
    n += countActive(node.children);
  }
  return n;
}

function countPostable(nodes: AccountTreeNode[]): number {
  let n = 0;
  for (const node of nodes) {
    if (node.is_postable) n += 1;
    n += countPostable(node.children);
  }
  return n;
}

function countByAccountType(nodes: AccountTreeNode[]): Partial<Record<AccountType, number>> {
  const counts: Partial<Record<AccountType, number>> = {};
  for (const node of nodes) {
    counts[node.account_type] = (counts[node.account_type] ?? 0) + 1;
    const childCounts = countByAccountType(node.children);
    for (const [type, count] of Object.entries(childCounts) as [AccountType, number][]) {
      counts[type] = (counts[type] ?? 0) + count;
    }
  }
  return counts;
}

function LevelChip({ label, sample, desc }: { label: string; sample?: string; desc: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {sample && (
        <span className="inline-flex items-center justify-center rounded-sm border border-[var(--color-brand-200)] bg-[color-mix(in_oklch,var(--color-brand-500)_8%,var(--bg-primary))] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--color-brand-700)]">
          {sample}
        </span>
      )}
      <span className="text-[var(--text-primary)] font-medium">{label}</span>
      <span className="text-[var(--text-tertiary)]">({desc})</span>
    </span>
  );
}

function ChevronLegend() {
  return <span className="text-[var(--text-tertiary)]">←</span>;
}
