'use client';

import { useState } from 'react';
import { Wifi, WifiOff, RefreshCw, CheckCircle, AlertTriangle } from 'lucide-react';
import { useAutoSync } from '../lib/useOffline';
import { toFa, cn } from '@/lib/utils';

/**
 * SyncStatusBar — یک bar نازک بالای صفحه که وضعیت sync را نشان می‌دهد
 *
 * states:
 *   - online + no pending: hidden (یا با تأخیر hidden می‌شود)
 *   - online + syncing: "در حال همگام‌سازی..."
 *   - online + pending: "X آیتم منتظر همگام‌سازی" + retry button
 *   - offline: "آفلاین"
 *   - offline + pending: "آفلاین · X آیتم محلی"
 */
export function SyncStatusBar() {
  const { online, pendingCount, syncing, lastResult, triggerSync } = useAutoSync();
  const [dismissedSuccess, setDismissedSuccess] = useState(false);

  // success briefly shown after a sync completes with no failures
  const recentlySynced =
    lastResult &&
    lastResult.attempted > 0 &&
    lastResult.failed === 0 &&
    !dismissedSuccess;

  // hidden state (online + no pending + nothing to show)
  if (online && pendingCount === 0 && !syncing && !recentlySynced) {
    return null;
  }

  // background color based on state
  let bg: string;
  let icon: React.ReactNode;
  let text: string;
  let textColor: string;

  if (!online) {
    bg = 'bg-[var(--warning-bg,#fef3c7)]';
    textColor = 'text-[var(--warning,#b45309)]';
    icon = <WifiOff size={14} />;
    text = pendingCount > 0
      ? `آفلاین · ${toFa(pendingCount)} آیتم محلی`
      : 'آفلاین — وقتی متصل شوید، sync خودکار اجرا می‌شود';
  } else if (syncing) {
    bg = 'bg-[var(--info-bg,#dbeafe)]';
    textColor = 'text-[var(--info,#1e40af)]';
    icon = <RefreshCw size={14} className="animate-spin" />;
    text = 'در حال همگام‌سازی...';
  } else if (pendingCount > 0) {
    bg = 'bg-[var(--warning-bg,#fef3c7)]';
    textColor = 'text-[var(--warning,#b45309)]';
    icon = <AlertTriangle size={14} />;
    text = `${toFa(pendingCount)} آیتم منتظر همگام‌سازی`;
  } else if (recentlySynced) {
    bg = 'bg-[var(--success-bg,#dcfce7)]';
    textColor = 'text-[var(--success,#15803d)]';
    icon = <CheckCircle size={14} />;
    text = `${toFa(lastResult!.succeeded)} آیتم همگام‌سازی شد`;
  } else {
    return null;
  }

  return (
    <div
      className={cn(
        'sticky top-0 z-40 px-4 py-2 flex items-center gap-2 text-xs border-b',
        bg,
        textColor,
        'border-current/10',
      )}
    >
      {icon}
      <span className="flex-1">{text}</span>
      {online && pendingCount > 0 && !syncing && (
        <button
          onClick={triggerSync}
          className="px-2 py-1 rounded bg-current/10 text-xs font-medium hover:bg-current/20 transition"
        >
          همگام‌سازی
        </button>
      )}
      {recentlySynced && (
        <button
          onClick={() => setDismissedSuccess(true)}
          className="text-xs underline"
        >
          بستن
        </button>
      )}
    </div>
  );
}

/**
 * NetworkBadge — یک badge کوچک که فقط online/offline نشان می‌دهد
 * (برای استفاده در header)
 */
export function NetworkBadge() {
  const { online, pendingCount } = useAutoSync();
  if (online && pendingCount === 0) {
    return (
      <span
        className="inline-flex items-center gap-1 text-[10px] opacity-70"
        title="آنلاین"
      >
        <Wifi size={10} />
      </span>
    );
  }
  if (!online) {
    return (
      <span
        className="inline-flex items-center gap-1 text-[10px] text-[var(--warning,#b45309)]"
        title="آفلاین"
      >
        <WifiOff size={10} />
        آفلاین
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 text-[10px] text-[var(--warning,#b45309)]"
      title={`${pendingCount} آیتم در انتظار همگام‌سازی`}
    >
      <RefreshCw size={10} />
      {toFa(pendingCount)}
    </span>
  );
}
