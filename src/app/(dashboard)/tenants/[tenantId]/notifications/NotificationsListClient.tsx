'use client';

import { confirmAction } from '@/components/ui/ConfirmDialog';


import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Bell, AlertCircle, AlertTriangle, CheckCircle2, Info, Trash2, Check, ChevronRight, RefreshCw, FileSignature, Wallet, Landmark, FileText, Cog } from 'lucide-react';
import { Alert, Badge, Button, Card, CardContent } from '@/components/ui';
import { PrintButton } from '@/components/print';
import { toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  markReadAction, markAllReadAction, deleteNotificationAction,
} from '@/features/notification/actions';
import type {
  Notification, NotifCategory, NotifSeverity,
} from '@/features/notification/api';

type Props = {
  tenantId: string;
  initialItems: Notification[];
  currentCategory?: NotifCategory;
  onlyUnread: boolean;
};

export function NotificationsListClient({
  tenantId, initialItems, currentCategory, onlyUnread,
}: Props) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const unreadCount = items.filter((n) => !n.is_read).length;

  const applyFilter = (next: { category?: NotifCategory; onlyUnread?: boolean }) => {
    const params = new URLSearchParams();
    const cat = next.category !== undefined ? next.category : currentCategory;
    const unread = next.onlyUnread !== undefined ? next.onlyUnread : onlyUnread;
    if (cat) params.set('category', cat);
    if (unread) params.set('only_unread', 'true');
    router.push(`/tenants/${tenantId}/notifications?${params.toString()}`);
  };

  const handleMarkRead = (id: string) => {
    setError(null);
    startTransition(async () => {
      const r = await markReadAction(tenantId, id);
      if (r.status === 'error') { setError(r.message); return; }
      setItems((cur) => cur.map((n) => n.id === id ? { ...n, is_read: true } : n));
    });
  };

  const handleMarkAllRead = () => {
    setError(null);
    startTransition(async () => {
      const r = await markAllReadAction(tenantId);
      if (r.status === 'error') { setError(r.message); return; }
      setItems((cur) => cur.map((n) => ({ ...n, is_read: true })));
    });
  };

  const handleDelete = async (id: string) => {
    if (!await confirmAction('این اعلان حذف شود؟')) return;
    setError(null);
    startTransition(async () => {
      const r = await deleteNotificationAction(tenantId, id);
      if (r.status === 'error') { setError(r.message); return; }
      setItems((cur) => cur.filter((n) => n.id !== id));
    });
  };

  return (
    <div className="space-y-4 mt-1">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">
            اعلانات
            {unreadCount > 0 && (
              <Badge variant="warning">{toFa(unreadCount)} خوانده‌نشده</Badge>
            )}
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            هشدارها و رویدادهای مهم سیستم
          </p>
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button
              variant="ghost" iconStart={<Check size={14} />}
              onClick={handleMarkAllRead} disabled={pending}
            >
              خواندن همه
            </Button>
          )}
          <PrintButton filename="notifications" />
          <Link href={`/tenants/${tenantId}/notifications/rules`}>
            <Button variant="ghost" iconStart={<Cog size={14} />}>
              قوانین خودکار
            </Button>
          </Link>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-3">
          <div className="flex items-center gap-2 flex-wrap">
            <CategoryFilter
              active={!currentCategory}
              onClick={() => applyFilter({ category: undefined })}
              icon={<Bell size={12} />}
            >
              همه
            </CategoryFilter>
            <CategoryFilter
              active={currentCategory === 'cheque'}
              onClick={() => applyFilter({ category: 'cheque' })}
              icon={<FileSignature size={12} />}
            >
              چک
            </CategoryFilter>
            <CategoryFilter
              active={currentCategory === 'budget'}
              onClick={() => applyFilter({ category: 'budget' })}
              icon={<Wallet size={12} />}
            >
              بودجه
            </CategoryFilter>
            <CategoryFilter
              active={currentCategory === 'bank'}
              onClick={() => applyFilter({ category: 'bank' })}
              icon={<Landmark size={12} />}
            >
              بانک
            </CategoryFilter>
            <CategoryFilter
              active={currentCategory === 'adjustment'}
              onClick={() => applyFilter({ category: 'adjustment' })}
              icon={<RefreshCw size={12} />}
            >
              تعدیلات
            </CategoryFilter>
            <CategoryFilter
              active={currentCategory === 'fiscal'}
              onClick={() => applyFilter({ category: 'fiscal' })}
              icon={<FileText size={12} />}
            >
              مالی
            </CategoryFilter>

            <div className="flex-1" />

            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox" checked={onlyUnread}
                onChange={(e) => applyFilter({ onlyUnread: e.target.checked })}
                className="w-4 h-4"
              />
              فقط خوانده‌نشده‌ها
            </label>
          </div>
        </CardContent>
      </Card>

      {error && <Alert variant="danger">{error}</Alert>}

      {/* List */}
      {items.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Bell size={36} className="mx-auto text-[var(--text-tertiary)] mb-3 opacity-50" />
            <h3 className="font-semibold text-[var(--text-primary)] mb-1">اعلانی وجود ندارد</h3>
            <p className="text-sm text-[var(--text-secondary)]">
              {onlyUnread
                ? 'هیچ اعلان خوانده‌نشده‌ای ندارید'
                : 'هنوز هیچ اعلانی برای شما ثبت نشده است'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-[var(--border-primary)]">
              {items.map((n) => (
                <NotificationCard
                  key={n.id}
                  tenantId={tenantId}
                  notification={n}
                  onMarkRead={() => handleMarkRead(n.id)}
                  onDelete={() => handleDelete(n.id)}
                  pending={pending}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ── Category Filter Chip ────────────────────────────────────

function CategoryFilter({
  active, onClick, icon, children,
}: {
  active: boolean; onClick: () => void;
  icon: React.ReactNode; children: React.ReactNode;
}) {
  return (
    <button
      type="button" onClick={onClick}
      className={`rounded-md border-2 px-3 py-1.5 text-xs flex items-center gap-1.5 transition-all ${
        active
          ? 'border-[var(--color-brand-500)] bg-[color-mix(in_oklch,var(--color-brand-500)_12%,var(--bg-elevated))] text-[var(--text-primary)] font-semibold shadow-sm'
          : 'border-[var(--border-primary)] bg-[var(--bg-secondary)] text-[var(--text-secondary)] hover:border-[var(--color-brand-300)] hover:bg-[var(--interactive-hover)]'
      }`}
    >
      {icon}
      {children}
    </button>
  );
}

// ── Notification Card ───────────────────────────────────────

function NotificationCard({
  tenantId, notification, onMarkRead, onDelete, pending,
}: {
  tenantId: string;
  notification: Notification;
  onMarkRead: () => void;
  onDelete: () => void;
  pending: boolean;
}) {
  const meta = getSeverityMeta(notification.severity);
  const Icon = meta.Icon;
  const actionUrl = notification.action_url.startsWith('/')
    ? `/tenants/${tenantId}${notification.action_url}`
    : notification.action_url;

  return (
    <div className={`p-4 transition-colors hover:bg-[var(--bg-secondary)]/30 ${
      !notification.is_read ? 'bg-[var(--bg-secondary)]/10' : ''
    }`}>
      <div className="flex items-start gap-3">
        <div className={`shrink-0 p-2 rounded-md ${meta.bg}`}>
          <Icon size={16} className={meta.color} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <h4 className={`text-sm leading-tight ${!notification.is_read ? 'font-semibold' : ''}`}>
                {notification.title}
                {!notification.is_read && (
                  <span className="inline-block w-2 h-2 rounded-full bg-[var(--accent,#3b82f6)] mr-2" />
                )}
              </h4>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                {notification.message}
              </p>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {!notification.is_read && (
                <button
                  type="button" title="علامت‌گذاری به‌عنوان خوانده‌شده"
                  onClick={onMarkRead} disabled={pending}
                  className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--success)] hover:bg-[var(--interactive-hover)]"
                >
                  <Check size={12} />
                </button>
              )}
              <button
                type="button" title="حذف"
                onClick={onDelete} disabled={pending}
                className="w-7 h-7 flex items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--danger)] hover:bg-[var(--interactive-hover)]"
              >
                <Trash2 size={11} />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 mt-2 flex-wrap">
            <Badge variant="default">{getCategoryLabel(notification.category)}</Badge>
            <span className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">
              {formatRelative(notification.created_at)}
            </span>

            {notification.action_url && (
              <Link
                href={actionUrl}
                onClick={() => !notification.is_read && onMarkRead()}
                className="inline-flex items-center gap-0.5 text-xs text-[var(--accent,#3b82f6)] hover:underline ms-auto"
              >
                {notification.action_label || 'مشاهده'}
                <ChevronRight size={11} />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Helpers ─────────────────────────────────────────────────

function getSeverityMeta(severity: NotifSeverity) {
  const map: Record<NotifSeverity, { Icon: any; bg: string; color: string }> = {
    info:    { Icon: Info,            bg: 'bg-[var(--info-bg,#dbeafe)]',     color: 'text-[var(--info,#1e40af)]'    },
    success: { Icon: CheckCircle2,    bg: 'bg-[var(--success-bg,#dcfce7)]',  color: 'text-[var(--success,#15803d)]' },
    warning: { Icon: AlertTriangle,   bg: 'bg-[var(--danger-bg,#fef3c7)]',   color: 'text-[var(--warning,#a16207)]' },
    danger:  { Icon: AlertCircle,     bg: 'bg-[var(--danger-bg,#fee2e2)]',   color: 'text-[var(--danger,#991b1b)]'  },
  };
  return map[severity] || map.info;
}

function getCategoryLabel(c: NotifCategory): string {
  const labels: Record<NotifCategory, string> = {
    cheque: 'چک',
    budget: 'بودجه',
    bank: 'بانک',
    adjustment: 'تعدیلات',
    fiscal: 'مالی',
    system: 'سیستم',
  };
  return labels[c] || c;
}

function formatRelative(iso: string): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHr / 24);

  if (diffMin < 1) return 'همین الان';
  if (diffMin < 60) return `${toFa(diffMin)} دقیقه پیش`;
  if (diffHr < 24) return `${toFa(diffHr)} ساعت پیش`;
  if (diffDay < 7) return `${toFa(diffDay)} روز پیش`;
  return formatIsoJalali(iso.slice(0, 10));
}
