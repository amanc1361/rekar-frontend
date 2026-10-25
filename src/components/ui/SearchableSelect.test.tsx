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
