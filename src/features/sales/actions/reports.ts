'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type {
  SalesSummary, SalesByPeriodRow, TopCustomerRow, TopProductRow, ReceivablesAgingRow,
} from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function salesSummaryAction(
  tenantId: string,
  opts: { fiscal_year_id?: string; as_of?: string } = {}
): Promise<ActionResult<SalesSummary>> {
  try {
    const data = await apiAuthed<SalesSummary>('/sales/reports/summary', {
      tenantId, query: opts as Record<string, string | undefined>,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function salesByPeriodAction(
  tenantId: string,
  opts: { fiscal_year_id?: string; from?: string; to?: string } = {}
): Promise<ActionResult<SalesByPeriodRow[]>> {
  try {
    const data = await apiAuthed<SalesByPeriodRow[]>('/sales/reports/by-period', {
      tenantId, query: opts as Record<string, string | undefined>,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function topCustomersAction(
  tenantId: string,
  opts: { fiscal_year_id?: string; limit?: number } = {}
): Promise<ActionResult<TopCustomerRow[]>> {
  try {
    const data = await apiAuthed<TopCustomerRow[]>('/sales/reports/top-customers', {
      tenantId,
      query: {
        fiscal_year_id: opts.fiscal_year_id,
        limit: opts.limit ? String(opts.limit) : undefined,
      },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function topProductsAction(
  tenantId: string,
  opts: { fiscal_year_id?: string; limit?: number } = {}
): Promise<ActionResult<TopProductRow[]>> {
  try {
    const data = await apiAuthed<TopProductRow[]>('/sales/reports/top-products', {
      tenantId,
      query: {
        fiscal_year_id: opts.fiscal_year_id,
        limit: opts.limit ? String(opts.limit) : undefined,
      },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function receivablesAgingAction(
  tenantId: string,
  asOf?: string
): Promise<ActionResult<ReceivablesAgingRow[]>> {
  try {
    const data = await apiAuthed<ReceivablesAgingRow[]>('/sales/reports/aging', {
      tenantId, query: { as_of: asOf },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
