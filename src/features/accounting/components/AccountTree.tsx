'use client';

import { useState } from 'react';
import { useEffect } from 'react';
import { ChevronDown, ChevronLeft, FileText, FolderOpen, Folder } from 'lucide-react';
import { cn, toFa } from '@/lib/utils';
import { Badge } from '@/components/ui';
import { ACCOUNT_TYPE_BADGES } from '@/features/accounting/helpers';
import type { AccountTreeNode } from '@/types/api';

type Props = {
  nodes: AccountTreeNode[];
  onSelect?: (account: AccountTreeNode) => void;
  selectedId?: string | null;
  showInactive?: boolean;
  collapseSignal?: number;
};

export function AccountTree({
  nodes,
  onSelect,
  selectedId,
  showInactive = false,
  collapseSignal = 0,
}: Props) {
  return (
    <ul className="space-y-1" role="tree">
      {nodes.map((n) => (
        <AccountTreeNodeView
          key={n.id}
          node={n}
          depth={0}
          onSelect={onSelect}
          selectedId={selectedId}
          showInactive={showInactive}
          collapseSignal={collapseSignal}
        />
      ))}
    </ul>
  );
}

function AccountTreeNodeView({
  node, depth, onSelect, selectedId, showInactive, collapseSignal,
}: {
  node: AccountTreeNode;
  depth: number;
  onSelect?: (a: AccountTreeNode) => void;
  selectedId?: string | null;
  showInactive: boolean;
  collapseSignal: number;
}) {
  const [open, setOpen] = useState(collapseSignal === 0 && depth < 1); // ریشه و سطح ۱ باز پیش‌فرض
  const hasChildren = node.children.length > 0;
  const isSelected = selectedId === node.id;

  useEffect(() => {
    if (collapseSignal > 0) {
      setOpen(false);
    }
  }, [collapseSignal]);

  if (!showInactive && !node.is_active) return null;

  const Icon = node.is_postable ? FileText : open && hasChildren ? FolderOpen : Folder;
  const hierarchyTone = getHierarchyTone(depth);

  const typeLabel = ACCOUNT_TYPE_BADGES[node.account_type] || { label: node.account_type, variant: 'default' as const };

  return (
    <li role="treeitem" aria-expanded={hasChildren ? open : undefined}>
      <div
        className={cn(
          'group flex min-h-10 items-center gap-1 rounded-md border border-transparent transition-colors',
          'hover:border-[var(--border-primary)] hover:bg-[var(--interactive-hover)]',
          isSelected && 'border-[var(--border-secondary)] bg-[var(--bg-tertiary)]',
          !node.is_active && 'opacity-50'
        )}
        style={{ paddingInlineStart: depth * 18 }}
      >
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:bg-[var(--bg-primary)] hover:text-[var(--text-primary)]"
            aria-label={open ? 'بستن' : 'باز کردن'}
          >
            {open ? <ChevronDown size={16} /> : <ChevronLeft size={16} />}
          </button>
        ) : (
          <span className="inline-block h-8 w-8 shrink-0" />
        )}

        <button
          type="button"
          onClick={() => onSelect?.(node)}
          className="flex min-w-0 flex-1 items-center gap-2 py-2 pe-2 text-start text-sm"
          disabled={!onSelect}
        >
          <Icon
            size={16}
            className={cn(
              'shrink-0',
              hierarchyTone
            )}
          />
          <span className="shrink-0 rounded-sm bg-[var(--bg-secondary)] px-2 py-1 font-mono text-xs tabular-nums text-[var(--text-secondary)] ring-1 ring-[var(--border-primary)]">
            {toFa(node.code)}
          </span>
          <span
            className={cn(
              'truncate text-[var(--text-primary)]',
              !node.is_postable && 'font-medium'
            )}
          >
            {node.name}
          </span>
          <LevelBadge level={node.level} />
          {node.is_postable && (
            <Badge variant={typeLabel.variant} className="ms-auto hidden shrink-0 sm:inline-flex">
              {typeLabel.label}
            </Badge>
          )}
          {!node.is_postable && hasChildren && (
            <span className="ms-auto hidden shrink-0 text-xs tabular-nums text-[var(--text-tertiary)] sm:inline">
              {toFa(node.children.length)} زیرشاخه
            </span>
          )}
        </button>
      </div>

      {hasChildren && open && (
        <ul role="group" className="space-y-0.5 mt-0.5">
          {node.children.map((c) => (
            <AccountTreeNodeView
              key={c.id}
              node={c}
              depth={depth + 1}
              onSelect={onSelect}
              selectedId={selectedId}
              showInactive={showInactive}
              collapseSignal={collapseSignal}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

function getHierarchyTone(depth: number): string {
  if (depth === 0) return 'text-[var(--color-brand-900)]';
  if (depth === 1) return 'text-[var(--color-brand-700)]';
  if (depth === 2) return 'text-[var(--color-brand-500)]';
  if (depth === 3) return 'text-[var(--color-brand-300)]';
  return 'text-[var(--color-brand-200)]';
}

// نمایش سطح حساب در کدینگ استاندارد ایران
const LEVEL_META: Record<number, { label: string; color: string }> = {
  0: { label: 'طبقه', color: '#6b7280' },
  1: { label: 'گروه', color: '#7c3aed' },
  2: { label: 'کل', color: '#2563eb' },
  3: { label: 'معین', color: '#059669' },
};

function LevelBadge({ level }: { level: number }) {
  const meta = LEVEL_META[level] ?? { label: 'معین', color: '#059669' };
  return (
    <span
      className="hidden shrink-0 md:inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium text-white"
      style={{ background: meta.color }}
    >
      {meta.label}
    </span>
  );
}
