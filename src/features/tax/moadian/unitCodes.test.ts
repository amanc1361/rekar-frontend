import { expect, it } from 'vitest';
import { resolveTaxUnitCode } from './unitCodes';

it('keeps items and their units separate and retains legacy defaults', () => {
  const codes = { 'عدد': '1627', 'goods:first:عدد': '1613', 'goods:second:عدد': '1612', 'goods:first:بسته': '1631' };
  expect(resolveTaxUnitCode(codes, 'goods', 'first', 'عدد')).toBe('1613');
  expect(resolveTaxUnitCode(codes, 'goods', 'second', 'عدد')).toBe('1612');
  expect(resolveTaxUnitCode(codes, 'goods', 'first', 'بسته')).toBe('1631');
  expect(resolveTaxUnitCode(codes, 'goods', 'third', 'عدد')).toBe('1627');
  expect(resolveTaxUnitCode(codes, 'service', 'first', 'عدد')).toBe('1627');
  expect(resolveTaxUnitCode(codes, 'goods', 'third', 'نامشخص')).toBe('');
});
