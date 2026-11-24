const PERSIAN_ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const PERSIAN_TEENS = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
const PERSIAN_TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const PERSIAN_HUNDREDS = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
const PERSIAN_SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون', 'کوادریلیون', 'کوینتیلیون', 'سکستیلیون', 'سپتیلیون'];

function threeDigitToPersianWords(value: number): string {
  const parts: string[] = [];
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;

  if (hundreds) parts.push(PERSIAN_HUNDREDS[hundreds]);
  if (rest >= 10 && rest < 20) {
    parts.push(PERSIAN_TEENS[rest - 10]);
  } else {
    const tens = Math.floor(rest / 10);
    const ones = rest % 10;
    if (tens) parts.push(PERSIAN_TENS[tens]);
    if (ones) parts.push(PERSIAN_ONES[ones]);
  }

  return parts.filter(Boolean).join(' و ');
}

export function amountToPersianWords(amount: number | string, currency = 'ریال'): string {
  const raw = String(amount).trim();
  const match = /^(-?)(\d*)(?:\.(\d*))?$/.exec(raw);
  if (!match) return Number.isFinite(Number(amount)) ? Number(amount).toLocaleString('fa-IR') + ' ' + currency : '';
  const digits = match[2].replace(/^0+/, '') || '0';
  const fraction = (match[3] ?? '').replace(/0+$/, '');
  const chunks = (digits.match(/\d{1,3}(?=(?:\d{3})*$)/g) ?? []).reverse().map(Number);
  if (chunks.length > PERSIAN_SCALES.length) return raw + ' ' + currency;

  const parts = chunks
    .map((chunk, index) => {
      if (!chunk) return '';
      return [threeDigitToPersianWords(chunk), PERSIAN_SCALES[index]].filter(Boolean).join(' ');
    })
    .filter(Boolean)
    .reverse();

  const whole = parts.join(' و ') || 'صفر';
  const decimal = fraction ? ' ممیز ' + [...fraction].map((d) => PERSIAN_ONES[Number(d)] || 'صفر').join(' ') : '';
  return `${match[1] && (digits !== '0' || fraction) ? 'منفی ' : ''}${whole}${decimal} ${currency}`;
}
