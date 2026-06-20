'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';

export type ActivityLog = {
  id: string;
  user_id: string | null;
  user_name: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  entity_label: string;
  summary: string;
  metadata?: Record<string, unknown> | null;
  ip_address?: string;
  created_at: string;
};

export type ActivityUser = {
  user_id: string;
  user_name: string;
};

export type ActivityFilter = {
  user_id?: string;
  entity_type?: string;
  action?: string;
  from?: string;
  to?: string;
  page?: number;
};

export type ActivityListResult = {
  data: ActivityLog[];
  total: number;
};

export async function listActivityLogsAction(
  tenantId: string,
  filter: ActivityFilter = {},
): Promise<ActionResult<ActivityListResult>> {
  try {
    const query: Record<string, string> = {};
    if (filter.user_id) query.user_id = filter.user_id;
    if (filter.entity_type) query.entity_type = filter.entity_type;
    if (filter.action) query.action = filter.action;
    if (filter.from) query.from = filter.from;
    if (filter.to) query.to = filter.to;
    if (filter.page) query.page = String(filter.page);

    const data = await apiAuthed<ActivityListResult>('/activity-logs', {
      tenantId,
      query,
    });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listActivityUsersAction(
  tenantId: string,
): Promise<ActionResult<ActivityUser[]>> {
  try {
    const data = await apiAuthed<ActivityUser[]>('/activity-logs/users', { tenantId });
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
