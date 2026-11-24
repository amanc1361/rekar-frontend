import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { NumericInputGuard } from '@/components/keyboard/NumericInputGuard';
import { MoneyInput } from './MoneyInput';

afterEach(cleanup);

it('groups Persian digits, keeps a raw decimal value and describes the focused amount', () => {
  function Form() {
    const [value, setValue] = useState('');
    return <><NumericInputGuard /><MoneyInput value={value} onChange={setValue} currency="تومان" /><output>{value}</output></>;
  }
  render(<Form />);
  const input = screen.getByRole<HTMLInputElement>('textbox');
  fireEvent.focus(input);
  fireEvent.input(input, { target: { value: '۱۲۳۴۵۶۷٫۵' } });
  expect(input.value).toBe('۱,۲۳۴,۵۶۷.۵');
  expect(screen.getByText('1234567.5')).toBeTruthy();
  expect(screen.getByRole('tooltip').textContent).toBe('یک میلیون و دویست و سی و چهار هزار و پانصد و شصت و هفت ممیز پنج تومان');
  fireEvent.blur(input);
  expect(screen.queryByRole('tooltip')).toBeNull();
});
