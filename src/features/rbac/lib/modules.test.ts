import { describe, expect, it } from 'vitest';
import { applyModuleBulk, moduleLabel } from './modules';

describe('applyModuleBulk', () => {
  const acc = ['acc:journal:read', 'acc:journal:create'];
  it('همه مجاز: همه‌ی مجوزهای ماژول اعطا و محدودیت‌های آن پاک', () => {
    const r = applyModuleBulk(['inv:product:read'], ['acc:journal:read'], acc, 'all');
    expect(r.grants.sort()).toEqual(['acc:journal:create', 'acc:journal:read', 'inv:product:read']);
    expect(r.denies).toEqual([]);
  });
  it('همه ممنوع: محدودیت صریح همه و اعطاهای ماژول پاک؛ ماژول‌های دیگر دست نمی‌خورند', () => {
    const r = applyModuleBulk(['acc:journal:create', 'inv:product:read'], [], acc, 'none');
    expect(r.grants).toEqual(['inv:product:read']);
    expect(r.denies.sort()).toEqual(['acc:journal:create', 'acc:journal:read']);
  });
  it('پیش‌فرض نقش: فقط تغییرهای مستقیم همان ماژول پاک', () => {
    const r = applyModuleBulk(['acc:journal:create'], ['acc:journal:read', 'pay:slip:read'], acc, 'reset');
    expect(r.grants).toEqual([]);
    expect(r.denies).toEqual(['pay:slip:read']);
  });
  it('نام فارسی ماژول', () => {
    expect(moduleLabel('fa')).toBe('دارایی ثابت');
    expect(moduleLabel('PAY')).toBe('حقوق و دستمزد');
  });
});
