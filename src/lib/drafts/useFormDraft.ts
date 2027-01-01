'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * پیش‌نویس خودکار فرم — پایه‌ی کار چندصفحه‌ای.
 *
 * امنیت دستگاه مشترک (فاز ۲):
 * - هر پیش‌نویس به «کاربر + شرکت» گره خورده است؛ هم در کلید ذخیره و هم
 *   داخل خود رکورد و فهرست مرکزی. کاربر بعدی روی همان مرورگر، پیش‌نویس
 *   کاربر قبلی را نه بازیابی می‌کند و نه در نشان «کار نیمه‌تمام» می‌بیند.
 * - با خروج کاربر، همه‌ی پیش‌نویس‌های او از دستگاه پاک می‌شود
 *   (clearDraftsForUser از نوار بالا صدا زده می‌شود) و ذخیره‌ی خودکارِ
 *   در حال انتظارِ فرم باز هم دیگر آن را برنمی‌گرداند.
 * - پیش‌نویس‌های نسخه‌ی قدیمی (v1) شناسه‌ی کاربر ندارند و معلوم نیست
 *   مال چه کسی‌اند؛ تصمیم امن این است که در اولین برخورد، بدون بازیابی
 *   پاک شوند — نه اینکه به کاربر فعلی نسبت داده شوند.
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

const PREFIX = 'rekar:draft:v2:';
const INDEX_KEY = 'rekar:draft-index:v2';
/** نسخه‌ی بدون شناسه‌ی کاربر — هرگز بازیابی نمی‌شود، فقط پاک می‌شود. */
const LEGACY_PREFIX = 'rekar:draft:v1:';
const LEGACY_INDEX_KEY = 'rekar:draft-index:v1';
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

/**
 * نسل پاک‌سازی هر کاربر. هنگام خروج بالا می‌رود تا تایمر ذخیره‌ی خودکارِ
 * فرمی که هنوز روی صفحه است، پیش‌نویس پاک‌شده را دوباره نسازد. فرم تازه‌ای
 * که بعد از ورود دوباره باز شود نسل جدید را می‌گیرد و عادی کار می‌کند.
 */
const clearGenerations = new Map<string, number>();
const generationOf = (userId: string) => clearGenerations.get(userId) ?? 0;

const segment = (value: string) => encodeURIComponent(value);

export function draftStorageKey(
  userId: string,
  tenantId: string,
  kind: string,
  docId?: string | null,
): string {
  return `${PREFIX}${segment(userId)}:${segment(tenantId)}:${segment(kind)}:${segment(docId || 'new')}`;
}

type Envelope<T> = {
  data: T;
  savedAt: number;
  userId: string;
  tenantId: string;
  /** نسخه‌ی سند روی سرور هنگام شروع ویرایش (برای سند موجود) */
  baseVersion?: string;
};

export type DraftIndexEntry = {
  key: string;
  label: string;
  href: string;
  savedAt: number;
  userId: string;
  tenantId: string;
};

// ── فهرست مرکزی ───────────────────────────────────────────────────

function isIndexEntry(value: unknown): value is DraftIndexEntry {
  if (!value || typeof value !== 'object') return false;
  const e = value as Partial<DraftIndexEntry>;
  return (
    typeof e.key === 'string' && e.key.startsWith(PREFIX) &&
    typeof e.label === 'string' &&
    typeof e.href === 'string' &&
    typeof e.savedAt === 'number' &&
    typeof e.userId === 'string' && e.userId.length > 0 &&
    typeof e.tenantId === 'string' && e.tenantId.length > 0 &&
    e.key.startsWith(`${PREFIX}${segment(e.userId)}:${segment(e.tenantId)}:`)
  );
}

function readIndex(): DraftIndexEntry[] {
  try {
    const raw = window.localStorage.getItem(INDEX_KEY);
    const list = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(list) ? list.filter(isIndexEntry) : [];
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

function removeKeys(keys: Iterable<string>) {
  for (const key of keys) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      /* */
    }
  }
}

function storedKeysWithPrefix(prefix: string): string[] {
  const keys: string[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(prefix)) keys.push(key);
    }
  } catch {
    /* */
  }
  return keys;
}

/**
 * پاک‌کردن امن پیش‌نویس‌های بدون شناسه‌ی کاربر (v1).
 * این‌ها به هیچ کاربری نسبت داده نمی‌شوند و بازیابی هم نمی‌شوند.
 * رکورد v2 مالکش را در کلید و داخل رکورد دارد و هنگام بازیابی دوباره
 * بررسی می‌شود؛ نبودنش در فهرست (مثلاً پرشدن سهمیه هنگام نوشتن فهرست)
 * دلیل حذف کار کاربر نیست و با خروج او از روی کلید پاک می‌شود.
 */
export function purgeUnownedDrafts() {
  if (typeof window === 'undefined') return;
  removeKeys(storedKeysWithPrefix(LEGACY_PREFIX));
  try {
    window.localStorage.removeItem(LEGACY_INDEX_KEY);
  } catch {
    /* */
  }
}

/**
 * همه‌ی پیش‌نویس‌های معتبر همین کاربر — برای نوار تب و «کارهای نیمه‌تمام».
 * بدون شناسه‌ی کاربر هیچ پیش‌نویسی برگردانده نمی‌شود.
 */
export function listDrafts(tenantId: string | undefined, userId: string): DraftIndexEntry[] {
  if (typeof window === 'undefined' || !userId) return [];
  purgeUnownedDrafts();
  const now = Date.now();
  return readIndex().filter(
    (e) =>
      e.userId === userId &&
      (!tenantId || e.tenantId === tenantId) &&
      now - e.savedAt < TTL_MS,
  );
}

/** آیا برای این آدرس، برای همین کاربر، پیش‌نویس ذخیره‌نشده هست؟ */
export function hasDraftFor(href: string, userId: string, tenantId?: string): boolean {
  return listDrafts(tenantId, userId).some((e) => e.href === href);
}

/** پاک‌سازی پیش‌نویس‌های منقضی و بی‌مالک — یک‌بار هنگام بارگذاری برنامه کافی است */
export function pruneExpiredDrafts() {
  if (typeof window === 'undefined') return;
  purgeUnownedDrafts();
  const now = Date.now();
  const list = readIndex();
  const keep: DraftIndexEntry[] = [];
  for (const e of list) {
    if (now - e.savedAt < TTL_MS) keep.push(e);
    else removeKeys([e.key]);
  }
  if (keep.length !== list.length) writeIndex(keep);
}

/**
 * پاک‌کردن همه‌ی پیش‌نویس‌های یک کاربر از این دستگاه — هنگام خروج.
 * پیش‌نویس‌های بی‌مالک قدیمی هم همراهش پاک می‌شوند.
 */
export function clearDraftsForUser(userId: string) {
  if (typeof window === 'undefined' || !userId) return;
  clearGenerations.set(userId, generationOf(userId) + 1);
  purgeUnownedDrafts();
  removeKeys(storedKeysWithPrefix(`${PREFIX}${segment(userId)}:`));
  writeIndex(readIndex().filter((e) => e.userId !== userId));
}

/** پاک‌کردن همه‌ی پیش‌نویس‌های این دستگاه، از هر کاربری. */
export function clearAllDrafts() {
  if (typeof window === 'undefined') return;
  for (const e of readIndex()) {
    clearGenerations.set(e.userId, generationOf(e.userId) + 1);
  }
  removeKeys(storedKeysWithPrefix(PREFIX));
  removeKeys(storedKeysWithPrefix(LEGACY_PREFIX));
  try {
    window.localStorage.removeItem(INDEX_KEY);
    window.localStorage.removeItem(LEGACY_INDEX_KEY);
    window.dispatchEvent(new CustomEvent('rekar:drafts-changed'));
  } catch {
    /* */
  }
}

// ── hook ──────────────────────────────────────────────────────────

type Options<T> = {
  /** شناسه‌ی کاربر فعلی — پیش‌نویس فقط برای همین کاربر ذخیره/بازیابی می‌شود */
  userId: string;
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
  userId, tenantId, kind, docId, baseVersion, value, onRestore, label, href, enabled = true,
}: Options<T>): DraftState {
  const active = enabled && !!userId && !!tenantId;
  const key = active ? draftStorageKey(userId, tenantId, kind, docId) : '';
  const [restoredAt, setRestoredAt] = useState<number | null>(null);
  const [savedAt, setSavedAt] = useState<number | null>(null);

  // عکس فوری از وضعیت اولیه، تا تشخیص دهیم کاربر واقعاً چیزی تغییر داده
  const initialSnapshot = useRef<string | null>(null);
  const restoredKey = useRef<string | null>(null);
  const suspended = useRef(false);
  /** خروج در تب دیگر پیش‌نویس را پاک کرده — این فرم دیگر ذخیره نمی‌کند */
  const externallyCleared = useRef(false);
  const generation = useRef(generationOf(userId));
  const onRestoreRef = useRef(onRestore);
  onRestoreRef.current = onRestore;

  // تعویض کاربر/سند در همان صفحه: نسل و وضعیت بازیابی از نو گرفته می‌شود.
  // این effect پیش از effectهای بازیابی و ذخیره اجرا می‌شود.
  const identity = `${userId}\n${key}`;
  const lastIdentity = useRef(identity);
  useEffect(() => {
    if (lastIdentity.current === identity) return;
    lastIdentity.current = identity;
    generation.current = generationOf(userId);
    externallyCleared.current = false;
    suspended.current = false;
    initialSnapshot.current = null;
    setRestoredAt(null);
    setSavedAt(null);
  }, [identity, userId]);

  const mayPersist = useCallback(
    () =>
      active &&
      !externallyCleared.current &&
      generation.current === generationOf(userId),
    [active, userId],
  );

  // پاک‌شدن پیش‌نویس در تب دیگر (خروج کاربر) نباید با تایپ بعدی برگردد
  useEffect(() => {
    if (!active) return;
    const onStorage = (e: StorageEvent) => {
      if (e.key === key && e.newValue === null) {
        externallyCleared.current = true;
        setSavedAt(null);
        setRestoredAt(null);
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [active, key]);

  // ── بازیابی، فقط یک‌بار برای هر کلید هنگام باز شدن فرم ──────────
  useEffect(() => {
    // پاک‌سازی پیش‌نویس‌های منقضی و بی‌مالک، یک‌بار در هر بارگذاری برنامه
    if (!pruned) {
      pruned = true;
      pruneExpiredDrafts();
    } else {
      purgeUnownedDrafts();
    }
    if (!active || restoredKey.current === key) return;
    restoredKey.current = key;
    initialSnapshot.current = JSON.stringify(value);
    if (!mayPersist()) return;
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return;
      const env = JSON.parse(raw) as Envelope<T>;
      const expired = Date.now() - env.savedAt > TTL_MS;
      // رکوردی که مالکش این کاربر/شرکت نیست هرگز بازیابی نمی‌شود
      const foreign = env.userId !== userId || env.tenantId !== tenantId;
      // سند روی سرور بعد از شروع این پیش‌نویس تغییر کرده → پیش‌نویس کهنه است
      const stale = !!docId && !!baseVersion && env.baseVersion !== baseVersion;
      if (expired || foreign || stale) {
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
  }, [active, key]);

  // ── ذخیره‌ی خودکار با تأخیر ────────────────────────────────────
  const serialized = active ? JSON.stringify(value) : '';
  useEffect(() => {
    if (!active || suspended.current || initialSnapshot.current === null) return;
    const t = window.setTimeout(() => {
      if (suspended.current || !mayPersist()) return;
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
        userId,
        tenantId,
        baseVersion: baseVersion ?? undefined,
      };
      try {
        window.localStorage.setItem(key, JSON.stringify(env));
        upsertIndex({ key, label, href, savedAt: env.savedAt, userId, tenantId });
        setSavedAt(env.savedAt);
      } catch {
        /* سهمیه پر — بی‌صدا ادامه */
      }
    }, DEBOUNCE_MS);
    return () => window.clearTimeout(t);
  }, [serialized, active, key, label, href, baseVersion, restoredAt, mayPersist, userId, tenantId]);

  const clear = useCallback(() => {
    suspended.current = true;
    if (key) {
      try {
        window.localStorage.removeItem(key);
      } catch {
        /* */
      }
      removeFromIndex(key);
    }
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
