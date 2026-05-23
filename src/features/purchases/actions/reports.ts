'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type {
  PurchasesSummary, PurchasesByPeriodRow, TopSupplierRow, TopPurchasedProductRow,
  PayablesAgingRow, SupplierStatement,
} from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

export async function purchasesSummaryAction(
  tenantId: string,
  opts: { fiscal_year_id?: string; as_of?: string } = {}
): Promise<ActionResult<PurchasesSummary>> {
  try {
    const data = await apiAuthed<PurchasesSummary>('/purchases/reports/summary', {
      tenantId, query: opts as Record<string, string | undefined>,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function purchasesByPeriodAction(
  tenantId: string,
  opts: { fiscal_year_id?: string; from?: string; to?: string } = {}
): Promise<ActionResult<PurchasesByPeriodRow[]>> {
  try {
    const data = await apiAuthed<PurchasesByPeriodRow[]>('/purchases/reports/by-period', {
      tenantId, query: opts as Record<string, string | undefined>,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function topSuppliersAction(
  tenantId: string,
  opts: { fiscal_year_id?: string; limit?: number } = {}
): Promise<ActionResult<TopSupplierRow[]>> {
  try {
    const data = await apiAuthed<TopSupplierRow[]>('/purchases/reports/top-suppliers', {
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

export async function topPurchasedProductsAction(
  tenantId: string,
  opts: { fiscal_year_id?: string; limit?: number } = {}
): Promise<ActionResult<TopPurchasedProductRow[]>> {
  try {
    const data = await apiAuthed<TopPurchasedProductRow[]>('/purchases/reports/top-products', {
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

export async function payablesAgingAction(
  tenantId: string,
  asOf?: string
): Promise<ActionResult<PayablesAgingRow[]>> {
  try {
    const data = await apiAuthed<PayablesAgingRow[]>('/purchases/reports/aging', {
      tenantId, query: { as_of: asOf },
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function supplierStatementAction(
  tenantId: string,
  supplierId: string,
  opts: { from?: string; to?: string } = {}
): Promise<ActionResult<SupplierStatement>> {
  try {
    const data = await apiAuthed<SupplierStatement>(`/purchases/suppliers/${supplierId}/statement`, {
      tenantId, query: opts as Record<string, string | undefined>,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
