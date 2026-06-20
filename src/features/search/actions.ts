'use server';

import { apiAuthed } from '@/lib/auth/session';
import { getErrorMessage } from '@/lib/api';

export type SearchHit = {
  type: string; // customer | supplier | product | sales_invoice | purchase_invoice | journal | treasury_tx | cheque | account
  id: string;
  title: string;
  subtitle: string;
};

type ActionResult<T> =
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

export async function globalSearchAction(
  tenantId: string,
  query: string,
): Promise<ActionResult<SearchHit[]>> {
  try {
    const data = await apiAuthed<{ hits: SearchHit[] }>('/search', {
      tenantId,
      query: { q: query },
    });
    return { status: 'success', data: data.hits ?? [] };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
