'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * پیش‌نویس خودکار فرم — پایه‌ی کار چندصفحه‌ای.
 *
 * کاربر فاکتور را نیمه‌کاره رها می‌کند، سراغ کاردکس می‌رود، برمی‌گردد و
 * همه‌چیز سر جایش است. این همان حسی است که پنجره‌های داخلی سپیدار
 * می‌دهند، بدون نگه‌داشتن چند صفحه‌ی زنده در حافظه.
 *
 * طراحی:
 * - ذخیره در localStorage با تأخیر کوتاه (debounce) تا هر کلید، نوشتن نشود.
 * - فقط وقتی فرم واقعاً تغییر کرده ذخیره می‌شود؛ باز کردن و بستن یک فرم
 *   خالی، پیش‌نویس بی‌معنا نمی‌سازد.
 * - برای ویرایش سند موجود، نسخه‌ی سند (updated_at) کنار پیش‌نویس ثبت
 *   می‌شود. اگر سند در این فاصله روی سرور عوض شده باشد، پیش‌نویس کهنه
 *   بازیابی نمی‌شود — وگرنه تغییرات همکار بی‌صدا بازنویسی می‌شد.
 * - پیش‌نویس‌های قدیمی‌تر از ۷ روز خودکار پاک می‌شوند.
 * - یک فهرست مرکزی نگه داشته می‌شود تا نوار تب بتواند نشان «ذخیره‌نشده»
 *   بگذارد و کاربر پیش‌نویس‌های رهاشده را پیدا کند.
 */

const PREFIX = 'rekar:draft:v1:';
const INDEX_KEY = 'rekar:draft-index:v1';
const TTL_MS = 7 * 24 * 3600_000;
const DEBOUNCE_MS = 700;
let pruned = false;
/**
 * زمان بارگذاری برنامه. پیش‌نویسی که در همین جلسه ذخیره شده، یعنی کاربر
 * فقط بین تب‌ها جابه‌جا شده — بی‌صدا بازیابی می‌شود. نوار «کار نیمه‌تمام
 * بازیابی شد» فقط برای کار جلسه‌ی قبل است، وگرنه با هر تعویض تب ظاهر
 * می‌شد و مزاحم بود.
 */
const SESSION_START = typeof window === 'undefined' ? 0 : Date.now();

type Envelope<T> = {
  data: T;
  savedAt: number;
  /** نسخه‌ی سند روی سرور هنگام شروع ویرایش (برای سند موجود) */
  baseVersion?: string;
};

export type DraftIndexEntry = {
  key: string;
  label: string;
  href: string;
  savedAt: number;
};

// ── فهرست مرکزی ───────────────────────────────────────────────────

function readIndex(): DraftIndexEntry[] {
  try {
    const raw = window.localStorage.getItem(INDEX_KEY);
    const list = raw ? (JSON.parse(raw) as DraftIndexEntry[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeIndex(list: DraftIndexEntry[]) {
  try {
    window.localStorage.setItem(INDEX_KEY, JSON.stringify(list));
    // نوار تب و بقیه‌ی شنونده‌ها در همین پنجره باخبر شوند
    window.dispatchEvent(new CustomEvent('rekar:drafts-changed'));
  } catch {
    /* سهمیه‌ی ذخیره پر است — پیش‌نویس اختیاری است، کار متوقف نمی‌شود */
  }
}

function upsertIndex(entry: DraftIndexEntry) {
  const list = readIndex().filter((e) => e.key !== entry.key);
  list.unshift(entry);
  writeIndex(list.slice(0, 50));
}

function removeFromIndex(key: string) {
  writeIndex(readIndex().filter((e) => e.key !== key));
}

/** همه‌ی پیش‌نویس‌های معتبر — برای نوار تب و فهرست «کارهای نیمه‌تمام» */
export function listDrafts(tenantId?: string): DraftIndexEntry[] {
  if (typeof window === 'undefined') return [];
  const now = Date.now();
  const list = readIndex().filter((e) => now - e.savedAt < TTL_MS);
  return tenantId ? list.filter((e) => e.key.startsWith(`${PREFIX}${tenantId}:`)) : list;
}

/** آیا برای این آدرس پیش‌نویس ذخیره‌نشده هست؟ */
export function hasDraftFor(href: string): boolean {
  return listDrafts().some((e) => e.href === href);
}

/** پاک‌سازی پیش‌نویس‌های منقضی — یک‌بار هنگام بارگذاری برنامه کافی است */
export function pruneExpiredDrafts() {
  if (typeof window === 'undefined') return;
  const now = Date.now();
  const list = readIndex();
  const keep: DraftIndexEntry[] = [];
  for (const e of list) {
    if (now - e.savedAt < TTL_MS) keep.push(e);
    else {
      try {
        window.localStorage.removeItem(e.key);
      } catch {
        /* */
      }
    }
  }
  if (keep.length !== list.length) writeIndex(keep);
}

// ── hook ──────────────────────────────────────────────────────────

type Options<T> = {
  tenantId: string;
  /** نوع فرم — مثلاً 'sales-invoice' یا 'journal-entry' */
  kind: string;
  /** شناسه‌ی سند در حالت ویرایش؛ خالی = سند جدید */
  docId?: string | null;
  /** نسخه‌ی سند روی سرور (updated_at) — فقط برای ویرایش */
  baseVersion?: string | null;
  /** وضعیت فعلی فرم، قابل سریال‌سازی به JSON */
  value: T;
  /** اعمال پیش‌نویس بازیابی‌شده روی state فرم */
  onRestore: (data: T) => void;
  /** برچسب برای فهرست پیش‌نویس‌ها و نوار تب */
  label: string;
  /** آدرسی که کاربر با آن به همین فرم برمی‌گردد */
  href: string;
  /** false = غیرفعال (مثلاً سند تأییدشده که دیگر ویرایش نمی‌شود) */
  enabled?: boolean;
};

export type DraftState = {
  /** یک پیش‌نویس بازیابی شد — برای نمایش نوار اطلاع */
  restoredAt: number | null;
  /** آخرین ذخیره‌ی خودکار */
  savedAt: number | null;
  /** پاک‌کردن پیش‌نویس — بعد از ذخیره‌ی موفق سند */
  clear: () => void;
  /** دور انداختن پیش‌نویس و شروع از نو */
  discard: () => void;
};

export function useFormDraft<T>({
  tenantId, kind, docId, baseVersion, value, onRestore, label, href, enabled = true,
}: Options<T>): DraftState {
  const key = `${PREFIX}${tenantId}:${kind}:${docId || 'new'}`;
  const [restoredAt, setRestoredAt] = useState<number | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  // عکس فوری از وضعیت اولیه، تا تشخیص دهیم کاربر واقعاً چیزی تغییر داده
  const initialSnapshot = useRef<string | null>(null);
  const restoredOnce = useRef(false);
  const suspended = useRef(false);
  const onRestoreRef = useRef(onRestore);
  onRestoreRef.current = onRestore;

  // ── بازیابی، فقط یک‌بار هنگام باز شدن فرم ─────────────────────
  useEffect(() => {
    // پاک‌سازی پیش‌نویس‌های منقضی، یک‌بار در هر بارگذاری برنامه
    if (!pruned) {
      pruned = true;
      pruneExpiredDrafts();
    }
    if (!enabled || restoredOnce.current) return;
    restoredOnce.current = true;
    initialSnapshot.current = JSON.stringify(value);
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return;
      const env = JSON.parse(raw) as Envelope<T>;
      const expired = Date.now() - env.savedAt > TTL_MS;
      // سند روی سرور بعد از شروع این پیش‌نویس تغییر کرده → پیش‌نویس کهنه است
      const stale = !!docId && !!baseVersion && env.baseVersion !== baseVersion;
      if (expired || stale) {
        window.localStorage.removeItem(key);
        removeFromIndex(key);
        return;
      }
      suspended.current = true;
      onRestoreRef.current(env.data);
      if (env.savedAt < SESSION_START) setRestoredAt(env.savedAt);
      setSavedAt(env.savedAt);
      // پس از اعمال state بازیابی‌شده، ذخیره دوباره فعال شود
      window.setTimeout(() => {
        suspended.current = false;
      }, 0);
    } catch {
      /* پیش‌نویس خراب — نادیده */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key]);

  // ── ذخیره‌ی خودکار با تأخیر ────────────────────────────────────
  const serialized = enabled ? JSON.stringify(value) : '';
  useEffect(() => {
    if (!enabled || suspended.current || initialSnapshot.current === null) return;
    const t = window.setTimeout(() => {
      if (suspended.current) return;
      // فرم به حالت اولیه برگشته (مثلاً کاربر همه را پاک کرده) → پیش‌نویس لازم نیست
      if (serialized === initialSnapshot.current && restoredAt === null) {
        try {
          window.localStorage.removeItem(key);
        } catch {
          /* */
        }
        removeFromIndex(key);
        return;
      }
      const env: Envelope<T> = {
        data: JSON.parse(serialized) as T,
        savedAt: Date.now(),
        baseVersion: baseVersion ?? undefined,
      };
      try {
        window.localStorage.setItem(key, JSON.stringify(env));
        upsertIndex({ key, label, href, savedAt: env.savedAt });
        setSavedAt(env.savedAt);
      } catch {
        /* سهمیه پر — بی‌صدا ادامه */
      }
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [serialized, enabled, key, label, href, baseVersion, restoredAt]);

  const clear = useCallback(() => {
    suspended.current = true;
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* */
    }
    removeFromIndex(key);
    setSavedAt(null);
    setRestoredAt(null);
  }, [key]);

  const discard = useCallback(() => {
    clear();
    // ساده‌ترین و مطمئن‌ترین راه برگشت به حالت اولیه: بارگذاری دوباره
    window.location.reload();
  }, [clear]);

  return { restoredAt, savedAt, clear, discard };
}
