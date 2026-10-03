import { isoToJalali, jalaliToIso, todayIsoDate } from '@/lib/utils/jalali';

/** امروز و آغاز ماه شمسی جاری (ISO میلادی) */
export function currentMonth(): { today: string; monthStart: string } {
  const today = todayIsoDate();
  const j = isoToJalali(today);
  return { today, monthStart: j ? jalaliToIso({ ...j, day: 1 }) : today };
}
