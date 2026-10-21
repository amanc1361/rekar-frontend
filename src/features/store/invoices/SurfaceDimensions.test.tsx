import { useState } from 'react';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { SurfaceDimensions, surfaceQuantity } from './SurfaceDimensions';

afterEach(cleanup);

it('updates total surface when count or dimensions change and preserves the count', () => {
  function Example() {
    const [line, setLine] = useState({ length: '1', width: '2', piece_count: '1', quantity: '2' });
    return <SurfaceDimensions line={line} unitName="مترمربع" onChange={(length, width, piece_count) =>
      setLine({ length, width, piece_count, quantity: surfaceQuantity(length, width, piece_count) })} />;
  }
  render(<Example />);
  fireEvent.change(screen.getByLabelText('تعداد کالای سطحی'), { target: { value: '۵' } });
  expect(screen.getByText('متراژ کل: ۱۰ مترمربع')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('عرض'), { target: { value: '3' } });
  expect(screen.getByText('متراژ کل: ۱۵ مترمربع')).toBeTruthy();
  expect((screen.getByLabelText('تعداد کالای سطحی') as HTMLInputElement).value).toBe('۵');
});
