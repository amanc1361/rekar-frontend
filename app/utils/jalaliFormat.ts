/**
 * فرمت‌کننده‌های sync تاریخ شمسی — مناسب برای رندر در PDF/SSR/قبل از hydration.
 * (بر خلاف کامپوننت PersianDate که داخل useEffect رندر می‌کند و اول null می‌دهد.)
 */

import moment from "moment-jalaali";
import {
  type AllowedDateInput,
  normalizeDbDate,
} from "@/app/types/date/dbdate";

let _loaded = false;
function ensureLoaded() {
  if (_loaded) return;
  moment.loadPersian({ dialect: "persian-modern", usePersianDigits: true });
  _loaded = true;
}

/**
 * تاریخ کامل شمسی — مثال: «۲۷ اردیبهشت ۱۴۰۵»
 */
export function formatJalaliFull(value: AllowedDateInput): string {
  ensureLoaded();
  const raw = normalizeDbDate(value);
  if (raw === undefined) return moment().format("jD jMMMM jYYYY");
  return moment(raw).format("jD jMMMM jYYYY");
}

/**
 * فرمت کوتاه برای جدول‌ها — مثال: «۲۷ اردیبهشت»
 * اگر تاریخ برای امروز باشد، ساعت برمی‌گرداند (مثل کامپوننت PersianDate).
 */
export function formatJalaliShort(value: AllowedDateInput): string {
  ensureLoaded();
  const raw = normalizeDbDate(value);
  if (raw === undefined) return "—";

  const m = moment(raw);
  const today = moment().format("jYYYY/jMM/jDD");
  const target = m.format("jYYYY/jMM/jDD");
  return today === target ? m.format("HH:mm") : m.format("jD jMMMM");
}

/**
 * فرمت عددی شمسی — مثال: «۱۴۰۵/۰۲/۲۷»
 */
export function formatJalaliNumeric(value: AllowedDateInput): string {
  ensureLoaded();
  const raw = normalizeDbDate(value);
  const m = raw === undefined ? moment() : moment(raw);
  return m.format("jYYYY/jMM/jDD");
}
