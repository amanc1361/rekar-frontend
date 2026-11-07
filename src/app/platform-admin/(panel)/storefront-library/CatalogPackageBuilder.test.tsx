import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, expect, it } from 'vitest';
import { CatalogPackageBuilder } from './CatalogPackageBuilder';

afterEach(cleanup);

function Harness({ kind }: { kind: 'templates' | 'modules' }) {
  const [value, setValue] = useState('');
  return <><CatalogPackageBuilder kind={kind} value={value} onChange={setValue} /><output data-testid="package-value">{value}</output></>;
}

it('creates and edits a central template without writing JSON', () => {
  render(<Harness kind="templates" />);
  fireEvent.click(screen.getByRole('button', { name: 'ساخت قالب جدید' }));
  fireEvent.change(screen.getByLabelText('نام قالب'), { target: { value: 'قالب مدرن پوشاک' } });
  fireEvent.change(screen.getByLabelText('چیدمان'), { target: { value: 'sonora' } });
  fireEvent.click(screen.getByRole('button', { name: '+ محصولات ویژه' }));
  const value = JSON.parse(screen.getByTestId('package-value').textContent || '{}');
  expect(value.name).toBe('قالب مدرن پوشاک');
  expect(value.design.layout).toBe('sonora');
  expect(value.sections).toEqual(expect.arrayContaining([expect.objectContaining({ id: 'featured' })]));
});

it('creates and edits a central module visually', () => {
  render(<Harness kind="modules" />);
  fireEvent.click(screen.getByRole('button', { name: 'ساخت ماژول جدید' }));
  fireEvent.change(screen.getByLabelText('نوع'), { target: { value: 'contact' } });
  fireEvent.change(screen.getByLabelText('عنوان دکمه'), { target: { value: 'گفت‌وگو با فروشگاه' } });
  const value = JSON.parse(screen.getByTestId('package-value').textContent || '{}');
  expect(value.kind).toBe('contact');
  expect(value.slot).toBe('floating');
  expect(value.config.label).toBe('گفت‌وگو با فروشگاه');
});
