const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export type JalaliDate = {
  year: number;
  month: number;
  day: number;
};

export const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

export const JALALI_WEEKDAYS = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

export function toEnglishDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
}

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

export function formatJalali(date: JalaliDate): string {
  return [
    toPersianDigits(date.year),
    toPersianDigits(String(date.month).padStart(2, '0')),
    toPersianDigits(String(date.day).padStart(2, '0')),
  ].join('/');
}

export function formatJalaliInput(value: string): string {
  const digits = toEnglishDigits(value).replace(/\D/g, '').slice(0, 8);
  const year = digits.slice(0, 4);
  let cursor = 4;
  const parts = [year].filter(Boolean);

  if (digits.length <= 4) {
    return toPersianDigits(parts.join('/'));
  }

  const firstMonthDigit = digits[cursor];
  let month = firstMonthDigit;
  cursor += 1;

  if (firstMonthDigit === '0' || firstMonthDigit === '1') {
    const secondMonthDigit = digits[cursor];
    if (secondMonthDigit) {
      const candidate = Number(`${firstMonthDigit}${secondMonthDigit}`);
      if (candidate >= 1 && candidate <= 12) {
        month = `${firstMonthDigit}${secondMonthDigit}`;
      }
      cursor += 1;
    }
  } else {
    month = `0${firstMonthDigit}`;
  }

  parts.push(month);

  const monthNumber = Number(month);
  const yearNumber = Number(year);
  const dayDigits = digits.slice(cursor, cursor + 2);
  if (dayDigits) {
    const maxDay = Number.isInteger(yearNumber) && monthNumber >= 1 && monthNumber <= 12
      ? getJalaliMonthLength(yearNumber, monthNumber)
      : 31;
    const firstDayDigit = dayDigits[0];
    let day = firstDayDigit;

    if (dayDigits[1]) {
      const candidate = Number(`${firstDayDigit}${dayDigits[1]}`);
      if (candidate >= 1 && candidate <= maxDay) {
        day = `${firstDayDigit}${dayDigits[1]}`;
      }
    }

    parts.push(day);
  }

  return toPersianDigits(parts.join('/'));
}

export function parseJalaliInput(value: string): JalaliDate | null {
  const normalized = toEnglishDigits(value.trim()).replace(/[.\-\s]+/g, '/');
  const parts = normalized.split('/').filter(Boolean);
  if (parts.length !== 3) return null;

  const [year, month, day] = parts.map((part) => Number(part));
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;

  const date = { year, month, day };
  return isValidJalaliDate(date) ? date : null;
}

export function isValidJalaliDate(date: JalaliDate): boolean {
  return Number.isInteger(date.year)
    && Number.isInteger(date.month)
    && Number.isInteger(date.day)
    && date.year >= 1200
    && date.year <= 1600
    && date.month >= 1
    && date.month <= 12
    && date.day >= 1
    && date.day <= getJalaliMonthLength(date.year, date.month);
}

export function getJalaliMonthLength(year: number, month: number): number {
  if (month <= 6) return 31;
  if (month <= 11) return 30;
  return isJalaliLeapYear(year) ? 30 : 29;
}

export function todayIsoDate(): string {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-');
}

export function isoToJalali(isoDate: string): JalaliDate | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  return gregorianToJalali(Number(match[1]), Number(match[2]), Number(match[3]));
}

export function formatIsoJalali(isoDate: string, fallback = '—'): string {
  if (!isoDate) return fallback;
  const jalaliDate = isoToJalali(isoDate);
  return jalaliDate ? formatJalali(jalaliDate) : isoDate;
}

/**
 * formatIsoDateTimeJalali — تاریخ + زمان شمسی از ISO timestamp
 * input: "2025-08-23T14:32:15Z" → "۱۴۰۴/۰۶/۰۱ ۱۴:۳۲"
 */
export function formatIsoDateTimeJalali(isoTimestamp: string, fallback = '—'): string {
  if (!isoTimestamp) return fallback;
  try {
    const date = new Date(isoTimestamp);
    if (isNaN(date.getTime())) return fallback;
    const isoDate = [
      date.getFullYear(),
      String(date.getMonth() + 1).padStart(2, '0'),
      String(date.getDate()).padStart(2, '0'),
    ].join('-');
    const jalali = isoToJalali(isoDate);
    if (!jalali) return fallback;
    const time = [
      String(date.getHours()).padStart(2, '0'),
      String(date.getMinutes()).padStart(2, '0'),
    ].join(':');
    return `${formatJalali(jalali)} ${toPersianDigits(time)}`;
  } catch {
    return fallback;
  }
}

export function jalaliToIso(date: JalaliDate): string {
  const gregorian = jalaliToGregorian(date.year, date.month, date.day);
  return [
    String(gregorian.year).padStart(4, '0'),
    String(gregorian.month).padStart(2, '0'),
    String(gregorian.day).padStart(2, '0'),
  ].join('-');
}

export function addJalaliMonths(date: JalaliDate, amount: number): JalaliDate {
  const monthIndex = date.year * 12 + (date.month - 1) + amount;
  const year = Math.floor(monthIndex / 12);
  const month = (monthIndex % 12) + 1;
  const day = Math.min(date.day, getJalaliMonthLength(year, month));
  return { year, month, day };
}

export function getMonthGrid(year: number, month: number): Array<JalaliDate | null> {
  const firstDayIso = jalaliToIso({ year, month, day: 1 });
  const firstDay = new Date(`${firstDayIso}T00:00:00`).getDay();
  const saturdayBasedOffset = (firstDay + 1) % 7;
  const days = getJalaliMonthLength(year, month);
  const cells: Array<JalaliDate | null> = [];

  for (let i = 0; i < saturdayBasedOffset; i += 1) cells.push(null);
  for (let day = 1; day <= days; day += 1) cells.push({ year, month, day });
  while (cells.length % 7 !== 0) cells.push(null);

  return cells;
}

function isJalaliLeapYear(year: number): boolean {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181,
    1210, 1635, 2060, 2097, 2192, 2262, 2324, 2394,
    2456, 3178,
  ];
  let jump = 0;
  let jp = breaks[0];
  let jm = 0;

  for (let i = 1; i < breaks.length; i += 1) {
    jm = breaks[i];
    jump = jm - jp;
    if (year < jm) break;
    jp = jm;
  }

  let n = year - jp;
  if (jump - n < 6) n = n - jump + Math.floor((jump + 4) / 33) * 33;
  const leap = (((((n + 1) % 33) - 1) % 4) + 4) % 4;
  return leap === 0;
}

function gregorianToJalali(gy: number, gm: number, gd: number): JalaliDate {
  const gdm = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = gy <= 1600 ? 0 : 979;
  gy -= gy <= 1600 ? 621 : 1600;
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days = (365 * gy)
    + Math.floor((gy2 + 3) / 4)
    - Math.floor((gy2 + 99) / 100)
    + Math.floor((gy2 + 399) / 400)
    - 80
    + gd
    + gdm[gm - 1];
  jy += 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  const jm = days < 186 ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
  const jd = 1 + (days < 186 ? days % 31 : (days - 186) % 30);
  return { year: jy, month: jm, day: jd };
}

function jalaliToGregorian(jy: number, jm: number, jd: number): JalaliDate & { dayOfYear: number } {
  let gy = jy <= 979 ? 621 : 1600;
  jy -= jy <= 979 ? 0 : 979;
  let days = (365 * jy)
    + Math.floor(jy / 33) * 8
    + Math.floor(((jy % 33) + 3) / 4)
    + 78
    + jd
    + (jm < 7 ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
  gy += 400 * Math.floor(days / 146097);
  days %= 146097;

  if (days > 36524) {
    gy += 100 * Math.floor(--days / 36524);
    days %= 36524;
    if (days >= 365) days += 1;
  }

  gy += 4 * Math.floor(days / 1461);
  days %= 1461;

  if (days > 365) {
    gy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }

  const dayOfYear = days + 1;
  let gd = dayOfYear;
  const kab = (gy % 4 === 0 && gy % 100 !== 0) || gy % 400 === 0;
  const months = [0, 31, kab ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  let gm = 1;
  for (; gm <= 12 && gd > months[gm]; gm += 1) gd -= months[gm];

  return { year: gy, month: gm, day: gd, dayOfYear };
}
