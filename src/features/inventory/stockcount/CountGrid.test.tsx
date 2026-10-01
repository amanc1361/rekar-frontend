import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CountGrid } from './CountGrid';
import { cellValue, emptyGrid, gridReducer } from './gridState';
import type { CountLine } from './types';

const line = (id: string, code: string, counted: string | null): CountLine => ({
  id, line_no: 1, variant_id: `v-${id}`, product_id: `p-${id}`, product_code: code, product_name: `کالا ${code}`,
  variant_label: '', base_unit: 'عدد', tracking_type: 'none', system_quantity_snapshot: '10', counted_quantity: counted,
  count_unit_id: null, count_unit_name: '', base_counted_quantity: counted, difference: null, counted_at: null,
  description: '', version: 1, units: [{ unit_id: 'u1', name: 'عدد', factor: '1', is_base: true }],
});

afterEach(cleanup);

describe('استقلال خانه‌های شمارش (بند ۲۸ و ۷۴)', () => {
  it('reducer: ویرایش یک ردیف فقط همان ردیف را تغییر می‌دهد', () => {
    let s = gridReducer(emptyGrid, { type: 'load', lines: [line('a', 'A', '10'), line('b', 'B', '20'), line('c', 'C', '30')] });
    s = gridReducer(s, { type: 'edit', id: 'b', qty: '25' });
    expect([cellValue(s, 'a'), cellValue(s, 'b'), cellValue(s, 'c')]).toEqual(['10', '25', '30']);
  });

  it('reducer: پاسخ سرور فقط همان ردیف را جایگزین می‌کند و پیش‌نویس بقیه دست نمی‌خورد', () => {
    let s = gridReducer(emptyGrid, { type: 'load', lines: [line('a', 'A', '10'), line('b', 'B', '20')] });
    s = gridReducer(s, { type: 'edit', id: 'a', qty: '11' });
    s = gridReducer(s, { type: 'saved', line: { ...line('b', 'B', '22'), version: 2 } });
    expect([cellValue(s, 'a'), cellValue(s, 'b')]).toEqual(['11', '22']);
  });

  it('reducer: شمارش‌نشده خالی است، نه صفر؛ و صفر مقدار معتبر است', () => {
    const s = gridReducer(emptyGrid, { type: 'load', lines: [line('a', 'A', null), line('b', 'B', '0')] });
    expect([cellValue(s, 'a'), cellValue(s, 'b')]).toEqual(['', '0']);
  });

  it('reducer: ردیف بی‌شناسه رد می‌شود (علت ریشه‌ای باگ قبلی: کلید مشترک undefined)', () => {
    const bad = { ...line('x', 'X', '1'), id: undefined as unknown as string };
    expect(() => gridReducer(emptyGrid, { type: 'load', lines: [line('a', 'A', '1'), bad] })).toThrow();
  });

  it('جدول: تایپ در ردیف B، ردیف‌های A و C را تغییر نمی‌دهد', () => {
    render(<CountGrid mode="counting" lines={[line('a', 'A', '10'), line('b', 'B', '20'), line('c', 'C', '30')]}
      onSave={vi.fn(async (l) => ({ ok: true as const, line: l }))} />);
    const cell = (code: string) => screen.getByLabelText(`مقدار شمارش‌شده ${code}`) as HTMLInputElement;
    fireEvent.change(cell('B'), { target: { value: '25' } });
    expect([cell('A').value, cell('B').value, cell('C').value]).toEqual(['10', '25', '30']);
    // نام هر ورودی یکتا و متعلق به شناسه‌ی ردیف
    expect(new Set([cell('A').name, cell('B').name, cell('C').name]).size).toBe(3);
  });

  it('جدول: ذخیره‌ی یک ردیف (blur) فقط همان ردیف را با نسخه‌ی خودش می‌فرستد', async () => {
    const onSave = vi.fn(async (l: CountLine, qty: string | null) => ({ ok: true as const, line: { ...l, counted_quantity: qty, version: l.version + 1 } }));
    render(<CountGrid mode="counting" lines={[line('a', 'A', '10'), line('b', 'B', '20'), line('c', 'C', '30')]} onSave={onSave} />);
    const b = screen.getByLabelText('مقدار شمارش‌شده B') as HTMLInputElement;
    fireEvent.change(b, { target: { value: '۲۵' } }); // ارقام فارسی
    fireEvent.blur(b);
    await vi.waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0].id).toBe('b');
    expect(onSave.mock.calls[0][1]).toBe('25');
    expect((screen.getByLabelText('مقدار شمارش‌شده A') as HTMLInputElement).value).toBe('10');
    expect((screen.getByLabelText('مقدار شمارش‌شده C') as HTMLInputElement).value).toBe('30');
  });
});
