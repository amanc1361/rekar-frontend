import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { Input } from '@/components/ui/Input';
import { CalendarPreference } from './CalendarPreference';

afterEach(cleanup);

it('keeps the submitted receipt date when the tenant changes calendar', () => {
  function receipt(format: string) {
    return <CalendarPreference format={format}>
      <form aria-label="رسید">
        <Input type="date" name="expiry" aria-label="تاریخ مصرف" defaultValue="2026-03-21" required />
      </form>
    </CalendarPreference>;
  }

  const { rerender } = render(receipt('jalali'));
  const expiry = () => screen.getByLabelText<HTMLInputElement>('تاریخ مصرف');
  const submitted = () => new FormData(screen.getByRole<HTMLFormElement>('form')).get('expiry');
  expect(expiry().value).toBe('۱۴۰۵/۰۱/۰۱');
  fireEvent.change(expiry(), { target: { value: '۱۴۰۵/۰۱/۰۲' } });
  expect(submitted()).toBe('2026-03-22');

  rerender(receipt('gregorian'));
  expect(expiry().type).toBe('date');
  expect(expiry().value).toBe('2026-03-22');
  fireEvent.change(expiry(), { target: { value: '2026-03-23' } });
  expect(submitted()).toBe('2026-03-23');
  rerender(receipt('jalali'));
  expect(expiry().value).toBe('۱۴۰۵/۰۱/۰۳');
});
