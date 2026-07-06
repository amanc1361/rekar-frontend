'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Cog, Plus, ArrowRight, Edit2, Trash2, Play, Power, Bell, Clock, FileSignature, Wallet, Landmark, FileText, RefreshCw, CheckCircle2, Receipt, PackageX } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  deleteRuleAction, runRuleAction, runAllRulesAction, updateRuleAction,
} from '@/features/notification/actions';
import type { AlertRule, RuleType, ScheduleType } from '@/features/notification/api';

type Props = {
  tenantId: string;
  initialRules: AlertRule[];
};

export function RulesListClient({ tenantId, initialRules }: Props) {
  const router = useRouter();
  const [rules, setRules] = useState(initialRules);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const handleDelete = async (id: string, name: string) => {
    if (!await confirmAction(`قانون «${name}» حذف شود؟`)) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteRuleAction(tenantId, id);
      if (r.status === 'error') { setError(r.message); return; }
      setRules((cur) => cur.filter((rl) => rl.id !== id));
    });
  };

  const handleRunNow = (id: string, name: string) => {
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const r = await runRuleAction(tenantId, id);
      if (r.status === 'error') { setError(r.message); return; }
      setSuccessMsg(`اجرا شد: ${toFa(r.data.notifications_created)} اعلان جدید از قانون «${name}» ساخته شد`);
      router.refresh();
    });
  };

  const handleRunAll = () => {
    setError(null);
    setSuccessMsg(null);
    startTransition(async () => {
      const r = await runAllRulesAction(tenantId);
      if (r.status === 'error') { setError(r.message); return; }
      setSuccessMsg(`${toFa(r.data.rules_evaluated)} قانون بررسی شد و ${toFa(r.data.notifications_created)} اعلان جدید ساخته شد`);
      router.refresh();
    });
  };

  const handleToggleActive = (rule: AlertRule) => {
    setError(null);
    startTransition(async () => {
      const r = await updateRuleAction(tenantId, rule.id, {
        name: rule.name, description: rule.description,
        params: rule.params, schedule: rule.schedule,
        is_active: !rule.is_active, severity: rule.severity,
      });
      if (r.status === 'error') { setError(r.message); return; }
      setRules((cur) => cur.map((rl) => rl.id === rule.id ? r.data : rl));
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            قوانین خودکار اعلانات
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            قوانینی که سیستم به‌صورت دوره‌ای بررسی می‌کند و در صورت تطابق، اعلان می‌سازد
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/tenants/${tenantId}/notifications`}>
            <Button variant="ghost" iconStart={<ArrowRight size={14} />}>بازگشت</Button>
          </Link>
          <Button
            variant="ghost" iconStart={<Play size={14} />}
            onClick={handleRunAll} loading={pending}
          >
            اجرای همه الان
          </Button>
          <Link href={`/tenants/${tenantId}/notifications/rules/new`}>
            <Button variant="primary" iconStart={<Plus size={14} />}>قانون جدید</Button>
          </Link>
        </div>
      </div>

      {error && <Alert variant="danger">{error}</Alert>}
      {successMsg && (
        <Alert variant="success">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={14} />
            {successMsg}
          </div>
        </Alert>
      )}

      {rules.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Cog size={36} className="mx-auto text-[var(--text-tertiary)] mb-3 opacity-50" />
            <h3 className="font-semibold text-[var(--text-primary)] mb-1">قانونی تعریف نشده</h3>
            <p className="text-sm text-[var(--text-secondary)] mb-4">
              با ساخت قوانین، سیستم به‌صورت خودکار شما را از رویدادهای مهم با خبر می‌کند
            </p>
            <Link href={`/tenants/${tenantId}/notifications/rules/new`}>
              <Button variant="primary" iconStart={<Plus size={14} />}>اولین قانون</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {rules.map((rule) => (
            <RuleCard
              key={rule.id}
              tenantId={tenantId}
              rule={rule}
              onDelete={() => handleDelete(rule.id, rule.name)}
              onRunNow={() => handleRunNow(rule.id, rule.name)}
              onToggleActive={() => handleToggleActive(rule)}
              pending={pending}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Rule Card ───────────────────────────────────────────────

function RuleCard({
  tenantId, rule, onDelete, onRunNow, onToggleActive, pending,
}: {
  tenantId: string;
  rule: AlertRule;
  onDelete: () => void;
  onRunNow: () => void;
  onToggleActive: () => void;
  pending: boolean;
}) {
  const typeMeta = getRuleTypeMeta(rule.rule_type);
  const Icon = typeMeta.icon;
  const scheduleLabel = getScheduleLabel(rule.schedule);
  const severityVariant = ({
    info: 'default', warning: 'warning', danger: 'danger', success: 'success',
  } as const)[rule.severity] || 'default';

  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <div className={`p-2 rounded-md shrink-0 ${typeMeta.bg}`}>
            <Icon size={16} className={typeMeta.color} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-sm">{rule.name}</h3>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <Badge variant={severityVariant as any}>{getSeverityLabel(rule.severity)}</Badge>
              <Badge variant="default">{typeMeta.label}</Badge>
              {rule.is_active ? (
                <Badge variant="success">فعال</Badge>
              ) : (
                <Badge variant="default">غیرفعال</Badge>
              )}
            </div>
          </div>
          <button
            type="button" title={rule.is_active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
            onClick={onToggleActive} disabled={pending}
            className={`w-7 h-7 flex items-center justify-center rounded ${
              rule.is_active
                ? 'text-[var(--success)] hover:bg-[var(--interactive-hover)]'
                : 'text-[var(--text-tertiary)] hover:bg-[var(--interactive-hover)]'
            }`}
          >
            <Power size={12} />
          </button>
        </div>

        {rule.description && (
          <p className="text-xs text-[var(--text-secondary)]">{rule.description}</p>
        )}

        {/* Params summary */}
        <div className="text-xs text-[var(--text-tertiary)]">
          {summarizeParams(rule.rule_type, rule.params)}
        </div>

        <div className="flex items-center gap-3 text-xs text-[var(--text-tertiary)] pt-2 border-t border-[var(--border-primary)]">
          <span className="flex items-center gap-1">
            <Clock size={11} />
            {scheduleLabel}
          </span>
          {rule.last_run_at && (
            <span dir="ltr" className="tabular-nums">
              آخرین اجرا: {formatIsoJalali(rule.last_run_at.slice(0, 10))}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 pt-2 border-t border-[var(--border-primary)]">
          <Button
            variant="ghost" size="sm" iconStart={<Play size={11} />}
            onClick={onRunNow} disabled={pending || !rule.is_active}
          >
            اجرای الان
          </Button>
          <div className="flex-1" />
          <Link href={`/tenants/${tenantId}/notifications/rules/${rule.id}/edit`}>
            <Button variant="ghost" size="sm" iconStart={<Edit2 size={11} />}>
              ویرایش
            </Button>
          </Link>
          <button
            type="button" title="حذف"
            onClick={onDelete} disabled={pending}
            className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
          >
            <Trash2 size={11} />
          </button>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Metadata ────────────────────────────────────────────────

function getRuleTypeMeta(t: RuleType) {
  const map: Record<RuleType, { label: string; icon: any; bg: string; color: string }> = {
    cheque_due_soon: {
      label: 'سررسید چک', icon: FileSignature,
      bg: 'bg-[var(--info-bg,#dbeafe)]', color: 'text-[var(--info,#1e40af)]'
    },
    cheque_overdue: {
      label: 'چک معوق', icon: FileSignature,
      bg: 'bg-[var(--danger-bg,#fee2e2)]', color: 'text-[var(--danger,#991b1b)]'
    },
    budget_overrun: {
      label: 'تجاوز بودجه', icon: Wallet,
      bg: 'bg-[var(--danger-bg,#fee2e2)]', color: 'text-[var(--danger,#991b1b)]'
    },
    unreconciled_bank: {
      label: 'تطبیق نشده بانک', icon: Landmark,
      bg: 'bg-[var(--danger-bg,#fef3c7)]', color: 'text-[var(--warning,#a16207)]'
    },
    open_entries_aged: {
      label: 'سند قدیمی', icon: FileText,
      bg: 'bg-[var(--bg-secondary)]', color: 'text-[var(--text-primary)]'
    },
    pending_adjustments: {
      label: 'تعدیلات معوق', icon: RefreshCw,
      bg: 'bg-[var(--bg-secondary)]', color: 'text-[var(--text-primary)]'
    },
    invoice_overdue: {
      label: 'فاکتور معوق', icon: Receipt,
      bg: 'bg-[var(--danger-bg,#fef3c7)]', color: 'text-[var(--warning,#a16207)]'
    },
    low_stock: {
      label: 'کم‌موجودی', icon: PackageX,
      bg: 'bg-[var(--danger-bg,#fef3c7)]', color: 'text-[var(--warning,#a16207)]'
    },
  };
  return map[t] || {
    label: t, icon: Bell,
    bg: 'bg-[var(--bg-secondary)]', color: 'text-[var(--text-tertiary)]'
  };
}

function getSeverityLabel(s: string) {
  const map: Record<string, string> = {
    info: 'اطلاع‌رسانی', warning: 'هشدار', danger: 'بحرانی', success: 'موفقیت',
  };
  return map[s] || s;
}

function getScheduleLabel(s: ScheduleType): string {
  const map: Record<ScheduleType, string> = {
    daily: 'روزانه', weekly: 'هفتگی', on_event: 'هنگام رویداد',
  };
  return map[s] || s;
}

function summarizeParams(ruleType: RuleType, params: any): string {
  switch (ruleType) {
    case 'cheque_due_soon':
      return params?.days_ahead ? `چک‌های ${toFa(params.days_ahead)} روز آینده` : 'چک‌های نزدیک سررسید';
    case 'budget_overrun':
      return params?.threshold_pct ? `وقتی به ${toFa(params.threshold_pct)}٪ بودجه رسید` : 'تجاوز از بودجه';
    case 'open_entries_aged':
      return params?.aged_days ? `بیش از ${toFa(params.aged_days)} روز در پیش‌نویس` : 'اسناد قدیمی';
    case 'invoice_overdue':
      return params?.grace_days ? `${toFa(params.grace_days)} روز پس از سررسید` : 'فاکتورهای سررسیدگذشته';
    case 'low_stock':
      return 'کالاهای رسیده به نقطه‌ی سفارش';
    default:
      return '';
  }
}
