'use client';

import { useState, useEffect, useCallback } from 'react';
import { syncOutbox, getPendingCount, type SyncResult } from './offlineRepo';

/**
 * useNetworkStatus — true اگر آنلاین، false اگر آفلاین
 *
 * در SSR همیشه true برمی‌گرداند (تا hydration mismatch نداشته باشیم)
 */
export function useNetworkStatus(): boolean {
  const [online, setOnline] = useState(true);

  useEffect(() => {
    if (typeof navigator === 'undefined') return;
    setOnline(navigator.onLine);

    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return online;
}

/**
 * useAutoSync — هنگام reconnect خودکار sync اجرا می‌کند
 *
 * Returns:
 *   pendingCount — تعداد آیتم‌های در outbox
 *   syncing — در حال sync
 *   lastResult — نتیجه آخرین sync
 *   triggerSync — manual trigger
 */
export function useAutoSync() {
  const online = useNetworkStatus();
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [lastResult, setLastResult] = useState<SyncResult | null>(null);

  const refresh = useCallback(async () => {
    try {
      const n = await getPendingCount();
      setPendingCount(n);
    } catch {
      // ignore
    }
  }, []);

  const triggerSync = useCallback(async () => {
    if (syncing) return;
    setSyncing(true);
    try {
      const r = await syncOutbox();
      setLastResult(r);
      await refresh();
    } finally {
      setSyncing(false);
    }
  }, [syncing, refresh]);

  // initial load
  useEffect(() => {
    void refresh();
  }, [refresh]);

  // auto-sync on reconnect
  useEffect(() => {
    if (online && pendingCount > 0) {
      void triggerSync();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

  // periodic refresh of pending count (every 5s if pending)
  useEffect(() => {
    if (pendingCount === 0) return;
    const interval = setInterval(() => {
      void refresh();
    }, 5000);
    return () => clearInterval(interval);
  }, [pendingCount, refresh]);

  return { online, pendingCount, syncing, lastResult, triggerSync, refresh };
}
