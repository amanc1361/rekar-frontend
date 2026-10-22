import { describe, expect, it } from 'vitest';
import { selectRetailFiscalYear } from './fiscal-year';
import type { FiscalYearAccounting } from '@/types/api';

const year = (id: string, start: string, end: string, status: FiscalYearAccounting['status'] = 'open') => ({
  id, name: id, start_date: start, end_date: end, status,
}) as FiscalYearAccounting;

describe('selectRetailFiscalYear', () => {
  it('uses the open year containing today even when another year is newer in the list', () => {
    const years = [year('future', '2027-03-21', '2028-03-19'), year('current', '2026-03-21', '2027-03-20')];
    expect(selectRetailFiscalYear(years, '2026-10-22')?.id).toBe('current');
  });

  it('falls back to the newest open year and never selects a closed year', () => {
    const years = [year('old', '2024-03-20', '2025-03-20'), year('closed', '2026-03-21', '2027-03-20', 'closed'), year('new', '2025-03-21', '2026-03-20')];
    expect(selectRetailFiscalYear(years, '2030-01-01')?.id).toBe('new');
    expect(selectRetailFiscalYear([years[1]], '2026-10-22')).toBeNull();
  });
});
