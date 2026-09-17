import type { LedgerAccount } from '@/types/api';

/**
 * حساب‌های پراستفاده‌ی اخیر — در مرورگر همان کاربر نگه داشته می‌شوند.
 *
 * صندوق، بانک و فروش روزی ده‌ها بار در سندها می‌آیند. به‌جای تایپ هر بار،
 * وقتی انتخابگر باز می‌شود و هنوز چیزی تایپ نشده، همین‌ها نشان داده می‌شوند.
 *
 * مرتب‌سازی ترکیبی است: تعداد استفاده مهم‌تر از تازگی، ولی حسابی که مدت‌هاست
 * استفاده نشده به‌مرور پایین می‌رود (نیم‌عمر ۳۰ روز).
 */

const KEY = 'rekar_recent_accounts_v1';
const MAX = 40;
const HALF_LIFE_MS = 30 * 24 * 3600_000;

type Entry = {
  account: LedgerAccount;
  count: number;
  lastUsed: number;
};

function load(tenantId: string): Entry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`${KEY}_${tenantId}`);
    const parsed = raw ? (JSON.parse(raw) as Entry[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function save(tenantId: string, entries: Entry[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${KEY}_${tenantId}`, JSON.stringify(entries.slice(0, MAX)));
  } catch {
    /* سهمیه پر — نادیده */
  }
}

/** امتیاز: تعداد استفاده با میرایی نمایی بر اساس زمان */
function score(e: Entry): number {
  const ageMs = Date.now() - e.lastUsed;
  const decay = Math.pow(0.5, ageMs / HALF_LIFE_MS);
  return e.count * decay;
}

/** ثبت استفاده از یک حساب */
export function recordAccountUse(tenantId: string, account: LedgerAccount): void {
  const entries = load(tenantId);
  const idx = entries.findIndex((e) => e.account.id === account.id);
  if (idx >= 0) {
    entries[idx].count += 1;
    entries[idx].lastUsed = Date.now();
    // اطلاعات حساب را تازه کن (نام ممکن است تغییر کرده باشد)
    entries[idx].account = account;
  } else {
    entries.push({ account, count: 1, lastUsed: Date.now() });
  }
  entries.sort((a, b) => score(b) - score(a));
  save(tenantId, entries);
}

/** پرکاربردترین حساب‌های اخیر */
export function recentAccounts(tenantId: string, limit = 8): LedgerAccount[] {
  return load(tenantId)
    .sort((a, b) => score(b) - score(a))
    .slice(0, limit)
    .map((e) => e.account);
}
