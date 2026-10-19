/**
 * جای فهرست کشویی نسبت به ورودی — برای فهرست‌های position:fixed.
 *
 * زیر ورودی اولویت دارد؛ فقط وقتی آنجا جا نیست و بالا جای بیشتری هست،
 * بالا می‌رود — و آن‌وقت لبه‌ی پایین فهرست به لبه‌ی بالای ورودی می‌چسبد
 * (bottom، نه top با ارتفاع فرضی؛ وگرنه فهرست کوتاه وسط صفحه معلق می‌ماند).
 * ارتفاع به فضای واقعی محدود است و فهرست هرگز از لبه‌های صفحه بیرون نمی‌زند.
 */
export type DropdownPos = {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
};

export function dropdownPlacement(r: DOMRect, minWidth = 300, preferredHeight = 288): DropdownPos {
  const margin = 8;
  const width = Math.min(Math.max(r.width, minWidth), window.innerWidth - margin * 2);
  const spaceBelow = window.innerHeight - r.bottom - margin;
  const spaceAbove = r.top - margin;
  const below = spaceBelow >= Math.min(preferredHeight, 200) || spaceBelow >= spaceAbove;
  const maxHeight = Math.max(120, Math.min(preferredHeight, (below ? spaceBelow : spaceAbove) - 4));
  // RTL: لبه‌ی راست فهرست هم‌تراز لبه‌ی راست ورودی، در محدوده‌ی صفحه
  const left = Math.min(Math.max(margin, r.right - width), window.innerWidth - width - margin);
  return below
    ? { top: r.bottom + 4, left, width, maxHeight }
    : { bottom: window.innerHeight - r.top + 4, left, width, maxHeight };
}
