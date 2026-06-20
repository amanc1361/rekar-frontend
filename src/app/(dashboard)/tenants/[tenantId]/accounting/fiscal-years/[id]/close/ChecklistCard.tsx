'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2, XCircle, AlertTriangle, Info, ListChecks,
  ChevronDown, ChevronUp, RefreshCw,
} from 'lucide-react';
import { Button, Card, CardContent, Badge } from '@/components/ui';
import { getClosingChecklistAction } from '@/features/accounting/actions';
import type { ClosingChecklist, ChecklistItem } from '@/features/accounting/api';

type Props = {
  tenantId: string;
  fyId: string;
  initial: ClosingChecklist | null;
};

export function ChecklistCard({ tenantId, fyId, initial }: Props) {
  const router = useRouter();
  const [checklist, setChecklist] = useState<ClosingChecklist | null>(initial);
  const [expanded, setExpanded] = useState(initial ? !initial.can_start : true);
  const [pending, startTransition] = useTransition();

  const refresh = () => {
    startTransition(async () => {
      const r = await getClosingChecklistAction(tenantId, fyId);
      if (r.status === 'success') {
        setChecklist(r.data);
        // اگر همه ok شد، collapse کن
        if (r.data.can_start && !r.data.has_issues) {
          setExpanded(false);
        }
      }
    });
  };

  if (!checklist) {
    return (
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center gap-2 text-sm text-[var(--text-tertiary)]">
            <ListChecks size={16} />
            خطا در بارگذاری چک‌لیست
            <Button
              variant="ghost" size="sm"
              iconStart={<RefreshCw size={12} className={pending ? 'animate-spin' : ''} />}
              onClick={refresh}
            >
              تلاش مجدد
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const blockerCount = checklist.items.filter((i) => i.severity === 'blocker' && !i.passed).length;
  const warningCount = checklist.items.filter((i) => i.severity === 'warning' && !i.passed).length;
  const passedCount = checklist.items.filter((i) => i.passed).length;
  const totalCount = checklist.items.length;

  let headerColor = 'bg-[var(--success-bg,#dcfce7)]';
  let headerIconColor = 'text-[var(--success,#15803d)]';
  let headerText = 'همه پیش‌نیازها تأیید شدند';

  if (blockerCount > 0) {
    headerColor = 'bg-[var(--danger-bg,#fee2e2)]';
    headerIconColor = 'text-[var(--danger,#991b1b)]';
    headerText = `${blockerCount} مورد بحرانی نیاز به اصلاح دارد`;
  } else if (warningCount > 0) {
    headerColor = 'bg-[var(--warning-bg,#fef3c7)]';
    headerIconColor = 'text-[var(--warning,#92400e)]';
    headerText = `${warningCount} هشدار — می‌توانید ادامه دهید`;
  }

  return (
    <Card>
      <CardContent className="p-0">
        {/* Header — clickable */}
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className={`w-full flex items-center justify-between gap-3 px-5 py-4 ${headerColor} hover:opacity-90 transition`}
        >
          <div className="flex items-center gap-3">
            <ListChecks size={20} className={headerIconColor} />
            <div className="text-start">
              <h3 className="font-semibold text-[var(--text-primary)]">چک‌لیست پیش‌نیازهای بستن</h3>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                {passedCount} از {totalCount} مورد تأیید · {headerText}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {checklist.can_start ? (
              <Badge variant="success">آماده بستن</Badge>
            ) : (
              <Badge variant="danger">مسدود</Badge>
            )}
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </div>
        </button>

        {/* Items */}
        {expanded && (
          <div className="border-t border-[var(--border-primary)]">
            {checklist.items.map((item) => (
              <ChecklistRow key={item.code} item={item} tenantId={tenantId} />
            ))}
            <div className="p-3 flex items-center justify-end border-t border-[var(--border-primary)] bg-[var(--bg-secondary)]">
              <Button
                variant="ghost" size="sm"
                iconStart={<RefreshCw size={13} className={pending ? 'animate-spin' : ''} />}
                onClick={refresh}
                disabled={pending}
              >
                بررسی مجدد
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Row ──────────────────────────────────────────────────

function ChecklistRow({ item, tenantId }: { item: ChecklistItem; tenantId: string }) {
  const icon = item.passed ? (
    <CheckCircle2 size={18} className="text-[var(--success)]" />
  ) : item.severity === 'blocker' ? (
    <XCircle size={18} className="text-[var(--danger)]" />
  ) : item.severity === 'warning' ? (
    <AlertTriangle size={18} className="text-[var(--warning)]" />
  ) : (
    <Info size={18} className="text-[var(--info,#1e40af)]" />
  );

  const actionURL = item.action_url
    ? item.action_url.startsWith('/tenants/')
      ? item.action_url
      : `/tenants/${tenantId}${item.action_url}`
    : null;

  return (
    <div className="flex items-start gap-3 px-5 py-3.5 border-b border-[var(--border-primary)] last:border-0">
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h4 className={`text-sm font-semibold ${item.passed ? 'text-[var(--text-primary)]' : 'text-[var(--text-primary)]'}`}>
            {item.title}
          </h4>
          {!item.passed && actionURL && item.action_label && (
            <Link href={actionURL} target="_blank">
              <Button variant="ghost" size="sm">{item.action_label} ←</Button>
            </Link>
          )}
        </div>
        <p className={`text-xs mt-1 leading-relaxed ${item.passed ? 'text-[var(--text-secondary)]' : 'text-[var(--text-secondary)]'}`}>
          {item.description}
        </p>
      </div>
    </div>
  );
}
