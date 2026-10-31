import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SearchableSelect } from './SearchableSelect';
afterEach(() => { cleanup(); vi.restoreAllMocks(); });
it('selects with Enter then advances past auxiliary buttons to the next input', () => {
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([{ width: 100 }] as unknown as DOMRectList);
  const change = vi.fn(); const submit = vi.fn();
  render(<form onSubmit={submit}><SearchableSelect advanceOnEnter aria-label="طرف حساب" options={[{ id: 'p', name: 'مشتری' }]} value={null} onChange={change} /><button type="button">تقویم</button><input aria-label="بعدی" /></form>);
  const input = screen.getByRole('combobox');
  fireEvent.focus(input); fireEvent.keyDown(input, { key: 'Enter' });
  expect(change).toHaveBeenCalledWith('p', expect.any(Object));
  expect(document.activeElement).toBe(screen.getByLabelText('بعدی'));
  expect(submit).not.toHaveBeenCalled();
});

it('reopens after picking while the input still has focus, including through the arrow', () => {
  const change = vi.fn();
  render(<SearchableSelect aria-label="کشور" options={[{ id: '1', name: 'ایران' }]} value="1" onChange={change} />);
  const input = screen.getByRole('combobox');
  fireEvent.focus(input);
  fireEvent.mouseDown(screen.getByRole('option', { name: 'ایران' }));
  expect(screen.queryByRole('listbox')).toBeNull();
  fireEvent.click(input);
  expect(screen.getByRole('option', { name: 'ایران' })).toBeTruthy();
  fireEvent.keyDown(input, { key: 'Escape' });
  fireEvent.click(screen.getByRole('button', { name: 'باز کردن کشور' }));
  expect(screen.getByRole('option', { name: 'ایران' })).toBeTruthy();
});

it('does not repeat server search when clicking an already open field', () => {
  const search = vi.fn();
  render(<SearchableSelect aria-label="جست‌وجو" options={[]} value={null} onChange={vi.fn()} onSearch={search} />);
  const input = screen.getByRole('combobox');
  fireEvent.focus(input);
  fireEvent.click(input);
  expect(search).toHaveBeenCalledTimes(1);
  expect(search).toHaveBeenCalledWith('');
});
