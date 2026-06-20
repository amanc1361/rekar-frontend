import { apiFetch } from '@/lib/api';

type AuthArgs = { accessToken: string; tenantId: string };

// ── Types ───────────────────────────────────────────────────────

export type NotifSeverity = 'info' | 'warning' | 'danger' | 'success';
export type NotifCategory = 'cheque' | 'budget' | 'bank' | 'adjustment' | 'fiscal' | 'system';

export type Notification = {
  id: string;
  user_id?: string | null;
  category: NotifCategory;
  type: string;
  severity: NotifSeverity;
  title: string;
  message: string;
  related_type: string;
  related_id?: string | null;
  action_url: string;
  action_label: string;
  metadata: Record<string, unknown>;
  is_read: boolean;
  read_at?: string | null;
  created_at: string;
};

export type RuleType =
  | 'cheque_due_soon' | 'cheque_overdue' | 'budget_overrun'
  | 'unreconciled_bank' | 'open_entries_aged' | 'pending_adjustments'
  | 'invoice_overdue' | 'low_stock';

export type ScheduleType = 'daily' | 'weekly' | 'on_event';

export type AlertRule = {
  id: string;
  name: string;
  description: string;
  rule_type: RuleType;
  params: Record<string, unknown>;
  schedule: ScheduleType;
  last_run_at?: string | null;
  next_run_at?: string | null;
  is_active: boolean;
  severity: NotifSeverity;
  created_at: string;
  updated_at: string;
};

export type CreateRuleRequest = {
  name: string;
  description?: string;
  rule_type: RuleType;
  params: Record<string, unknown>;
  schedule: ScheduleType;
  is_active: boolean;
  severity: NotifSeverity;
};

export type UpdateRuleRequest = {
  name: string;
  description?: string;
  params: Record<string, unknown>;
  schedule: ScheduleType;
  is_active: boolean;
  severity: NotifSeverity;
};

export type EngineRunResponse = {
  rules_evaluated: number;
  notifications_created: number;
  errors: string[];
};

// ── Notifications ───────────────────────────────────────────────

export type NotifListFilters = {
  only_unread?: boolean;
  category?: NotifCategory;
  limit?: number;
  before?: string;
};

export async function listNotificationsApi(
  args: AuthArgs, filters?: NotifListFilters,
): Promise<Notification[]> {
  return apiFetch<Notification[]>('/notifications', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      only_unread: filters?.only_unread ? 'true' : undefined,
      category: filters?.category,
      limit: filters?.limit?.toString(),
      before: filters?.before,
    } as any,
  });
}

export async function unreadCountApi(args: AuthArgs): Promise<{ count: number }> {
  return apiFetch<{ count: number }>('/notifications/unread-count', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function markReadApi(args: AuthArgs, id: string): Promise<{ marked: boolean }> {
  return apiFetch<{ marked: boolean }>(`/notifications/${id}/read`, {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function markAllReadApi(args: AuthArgs): Promise<{ marked: boolean }> {
  return apiFetch<{ marked: boolean }>('/notifications/mark-all-read', {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteNotificationApi(args: AuthArgs, id: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/notifications/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ── Rules ───────────────────────────────────────────────────────

export async function listRulesApi(args: AuthArgs): Promise<AlertRule[]> {
  return apiFetch<AlertRule[]>('/notifications/rules', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function getRuleApi(args: AuthArgs, id: string): Promise<AlertRule> {
  return apiFetch<AlertRule>(`/notifications/rules/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createRuleApi(args: AuthArgs, req: CreateRuleRequest): Promise<AlertRule> {
  return apiFetch<AlertRule>('/notifications/rules', {
    method: 'POST', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function updateRuleApi(args: AuthArgs, id: string, req: UpdateRuleRequest): Promise<AlertRule> {
  return apiFetch<AlertRule>(`/notifications/rules/${id}`, {
    method: 'PUT', body: req,
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function deleteRuleApi(args: AuthArgs, id: string): Promise<{ deleted: boolean }> {
  return apiFetch<{ deleted: boolean }>(`/notifications/rules/${id}`, {
    method: 'DELETE',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function runRuleApi(args: AuthArgs, id: string): Promise<EngineRunResponse> {
  return apiFetch<EngineRunResponse>(`/notifications/rules/${id}/run`, {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function runAllRulesApi(args: AuthArgs): Promise<EngineRunResponse> {
  return apiFetch<EngineRunResponse>('/notifications/run-all', {
    method: 'POST',
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}
