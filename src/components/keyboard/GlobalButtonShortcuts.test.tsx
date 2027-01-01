import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { GlobalButtonShortcuts } from './GlobalButtonShortcuts';
import { claimLocalShortcuts } from './localShortcuts';

// jsdom ابعاد واقعی ندارد؛ دکمه‌ها باید «قابل مشاهده» دیده شوند.
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    width: 80, height: 32, top: 0, left: 0, right: 80, bottom: 32, x: 0, y: 0,
    toJSON: () => ({}),
  } as DOMRect);
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function press(key: string) {
  fireEvent.keyDown(document.body, { key, bubbles: true, cancelable: true });
}

it('F4 بدون ادعای محلی دکمه‌ی حذف را کلیک می‌کند (رفتار سراسری حفظ شده)', () => {
  const onDelete = vi.fn();
  render(<><GlobalButtonShortcuts /><button type="button" onClick={onDelete}>حذف ردیف</button></>);
  press('F4');
  expect(onDelete).toHaveBeenCalledTimes(1);
});

it('F4 با ادعای محلی فرم سند/صندوق ردیف حذف نمی‌کند', () => {
  const onDelete = vi.fn();
  const release = claimLocalShortcuts(['F2', 'F4']);
  try {
    render(<><GlobalButtonShortcuts /><button type="button" onClick={onDelete}>حذف ردیف</button></>);
    press('F4');
    expect(onDelete).not.toHaveBeenCalled();
  } finally {
    release();
  }
  // بعد از آزادشدن ادعا (unmount فرم) رفتار سراسری برمی‌گردد
  press('F4');
  expect(onDelete).toHaveBeenCalledTimes(1);
});

it('F2 و F6 ادعاشده (صندوق) دکمه‌ی جدید/ویرایش را کلیک نمی‌کنند', () => {
  const onNew = vi.fn();
  const onEdit = vi.fn();
  const release = claimLocalShortcuts(['F2', 'F4', 'F6', 'Escape']);
  try {
    render(
      <>
        <GlobalButtonShortcuts />
        <button type="button" onClick={onNew}>سند جدید</button>
        <button type="button" onClick={onEdit}>ویرایش</button>
      </>,
    );
    press('F2');
    press('F6');
    expect(onNew).not.toHaveBeenCalled();
    expect(onEdit).not.toHaveBeenCalled();
  } finally {
    release();
  }
  expect(screen.getByText('سند جدید')).toBeTruthy();
});
