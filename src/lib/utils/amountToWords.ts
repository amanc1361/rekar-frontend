const PERSIAN_ONES = ['', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const PERSIAN_TEENS = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
const PERSIAN_TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const PERSIAN_HUNDREDS = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
const PERSIAN_SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون'];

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
  const numeric = Math.trunc(Math.abs(Number(amount) || 0));
  if (numeric === 0) return `صفر ${currency}`;

  const chunks: number[] = [];
  let remaining = numeric;
  while (remaining > 0) {
    chunks.push(remaining % 1000);
    remaining = Math.floor(remaining / 1000);
  }

  const parts = chunks
    .map((chunk, index) => {
      if (!chunk) return '';
      return [threeDigitToPersianWords(chunk), PERSIAN_SCALES[index]].filter(Boolean).join(' ');
    })
    .filter(Boolean)
    .reverse();

  return `${parts.join(' و ')} ${currency}`;
}
