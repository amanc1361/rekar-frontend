'use client';

import { useState, useEffect, useRef, useTransition, useCallback } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Bell, AlertCircle, AlertTriangle, CheckCircle2, Info,
  X, Check, ChevronRight,
} from 'lucide-react';
import { toFa } from '@/lib/utils';
import { formatIsoJalali } from '@/lib/utils/jalali';
import {
  unreadCountAction, listNotificationsAction,
  markReadAction, markAllReadAction,
} from '@/features/notification/actions';
import type { Notification, NotifSeverity } from '@/features/notification/api';

export function NotificationBell() {
  const params = useParams();
  const tenantId = params?.tenantId as string | undefined;

  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [pending, startTransition] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  // polling برای unread count (هر ۶۰ ثانیه)
  const refreshCount = useCallback(async () => {
    if (!tenantId) return;
    const r = await unreadCountAction(tenantId);
    if (r.status === 'success') setUnreadCount(r.data.count);
  }, [tenantId]);

  useEffect(() => {
    if (!tenantId) return;
    refreshCount();
    const interval = setInterval(refreshCount, 60_000);
    return () => clearInterval(interval);
  }, [refreshCount, tenantId]);

  // بارگذاری لیست وقتی open می‌شود
  useEffect(() => {
    if (!open || !tenantId) return;
    setLoading(true);
    listNotificationsAction(tenantId, { limit: 10 }).then((r) => {
      if (r.status === 'success') setItems(r.data);
      setLoading(false);
    });
  }, [open, tenantId]);

  // کلیک بیرون → بستن
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClick);
      return () => document.removeEventListener('mousedown', handleClick);
    }
  }, [open]);

  const handleMarkRead = (id: string) => {
    if (!tenantId) return;
    startTransition(async () => {
      await markReadAction(tenantId, id);
      setItems((cur) => cur.map((n) => n.id === id ? { ...n, is_read: true } : n));
      refreshCount();
    });
  };

  const handleMarkAllRead = () => {
    if (!tenantId) return;
    startTransition(async () => {
      await markAllReadAction(tenantId);
      setItems((cur) => cur.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
    });
  };

  // اگر در صفحه‌ای بدون tenantId هستیم، چیزی نشان نده
  if (!tenantId) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="relative w-9 h-9 flex items-center justify-center rounded-md hover:bg-[var(--interactive-hover)] transition-colors"
        title="اعلانات"
      >
        <Bell size={16} className="text-[var(--text-secondary)]" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -end-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--danger,#dc2626)] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
            {unreadCount > 99 ? '۹۹+' : toFa(unreadCount)}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute end-0 top-full mt-2 w-96 max-w-[calc(100vw-2rem)] max-sm:fixed max-sm:inset-x-2 max-sm:top-16 max-sm:w-auto max-sm:max-w-none z-30 bg-[var(--bg-elevated)] border border-[var(--border-primary)] rounded-xl shadow-lg overflow-hidden animate-in">
          {/* Header */}
          <div className="px-4 py-3 border-b border-[var(--border-primary)] flex items-center justify-between">
            <h3 className="font-semibold text-sm flex items-center gap-2">
              <Bell size={14} />
              اعلانات
              {unreadCount > 0 && (
                <span className="text-xs px-1.5 py-0.5 rounded bg-[var(--danger-bg,#fee2e2)] text-[var(--danger,#991b1b)]">
                  {toFa(unreadCount)}
                </span>
              )}
            </h3>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                disabled={pending}
                className="text-xs text-[var(--accent,#3b82f6)] hover:underline disabled:opacity-50"
              >
                خواندن همه
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-96 overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-xs text-[var(--text-tertiary)]">
                در حال بارگذاری...
              </div>
            ) : items.length === 0 ? (
              <div className="p-8 text-center">
                <Bell size={24} className="mx-auto text-[var(--text-tertiary)] mb-2 opacity-50" />
                <p className="text-xs text-[var(--text-tertiary)]">اعلانی وجود ندارد</p>
              </div>
            ) : (
              items.map((n) => (
                <NotificationItem
                  key={n.id}
                  tenantId={tenantId!}
                  notification={n}
                  onMarkRead={() => handleMarkRead(n.id)}
                  onClickAction={() => setOpen(false)}
                />
              ))
            )}
          </div>

          {/* Footer */}
          <div className="px-4 py-2 border-t border-[var(--border-primary)] text-center">
            <Link
              href={`/tenants/${tenantId}/notifications`}
              onClick={() => setOpen(false)}
              className="text-xs text-[var(--accent,#3b82f6)] hover:underline"
            >
              مشاهده همه اعلانات
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Individual Item ─────────────────────────────────────────

function NotificationItem({
  tenantId, notification, onMarkRead, onClickAction,
}: {
  tenantId: string;
  notification: Notification;
  onMarkRead: () => void;
  onClickAction: () => void;
}) {
  const meta = getSeverityMeta(notification.severity);
  const Icon = meta.Icon;
  const actionUrl = notification.action_url.startsWith('/')
    ? `/tenants/${tenantId}${notification.action_url}`
    : notification.action_url;

  const handleClick = () => {
    if (!notification.is_read) onMarkRead();
    onClickAction();
  };

  return (
    <div className={`px-4 py-3 border-b border-[var(--border-primary)] last:border-0 transition-colors hover:bg-[var(--bg-secondary)]/40 ${
      !notification.is_read ? 'bg-[var(--bg-secondary)]/20' : ''
    }`}>
      <div className="flex items-start gap-3">
        <div className={`shrink-0 p-1.5 rounded-md ${meta.bg}`}>
          <Icon size={13} className={meta.color} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4 className={`text-sm leading-tight ${!notification.is_read ? 'font-semibold' : 'font-normal'}`}>
              {notification.title}
            </h4>
            {!notification.is_read && (
              <span className="w-2 h-2 rounded-full bg-[var(--accent,#3b82f6)] shrink-0 mt-1.5" />
            )}
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
            {notification.message}
          </p>
          <div className="flex items-center justify-between mt-2 gap-2">
            <span className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">
              {formatRelative(notification.created_at)}
            </span>
            {notification.action_url && (
              <Link
                href={actionUrl}
                onClick={handleClick}
                className="inline-flex items-center gap-0.5 text-xs text-[var(--accent,#3b82f6)] hover:underline"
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
