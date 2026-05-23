/**
 * cn — همان twMerge ولی بدون dependency
 *
 * فقط className ها را با فاصله جوین می‌کند و undefined/false را کنار می‌گذارد.
 * برای merge هوشمندانه‌ی Tailwind classes (که یکی override کند دیگری را) از
 * یک utility ساده‌ی manual استفاده می‌کنیم — برای کاربردهای پیچیده‌تر می‌توان
 * بعداً tailwind-merge اضافه کرد.
 */
export type ClassValue = string | number | boolean | undefined | null | ClassValue[];

export function cn(...inputs: ClassValue[]): string {
  const result: string[] = [];
  for (const input of inputs) {
    if (!input) continue;
    if (typeof input === 'string' || typeof input === 'number') {
      result.push(String(input));
    } else if (Array.isArray(input)) {
      const inner = cn(...input);
      if (inner) result.push(inner);
    }
  }
  return result.join(' ');
}
