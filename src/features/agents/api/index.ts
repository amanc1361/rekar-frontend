import { apiFetch } from '@/lib/api';
import type {
  SalesAgent, CommissionRule, Commission, MarketerAttribution, VisitLog, AgentStats,
  AgentType, AgentStatus, CommissionType, CommissionBase, RuleScope, CommissionStatus,
  VisitOutcome,
  AgentCredential, AgentSession, CreateCredentialInput, UpdateCredentialInput,
} from '@/types/api';

type AuthArgs = { accessToken: string; tenantId: string };

// ════════════════════════════════════════════════════════════════
// AGENTS
// ════════════════════════════════════════════════════════════════

export type CreateAgentInput = {
  user_id?: string | null;
  code: string;
  full_name: string;
  national_code?: string;
  phone?: string;
  email?: string;
  address?: string;
  agent_type: AgentType;
  territory?: string;
  can_issue_invoices?: boolean;
  visit_allowance_per_day?: string | null;
  default_commission_type?: CommissionType;
  default_commission_rate?: string | null;
  default_fixed_per_invoice?: string | null;
  default_commission_base?: CommissionBase;
  marketer_validity_months?: number | null;
  status?: AgentStatus;
  hire_date?: string;
  notes?: string;
};

export async function listAgentsApi(
  args: AuthArgs,
  opts: { type?: AgentType; only_active?: boolean; q?: string } = {},
): Promise<SalesAgent[]> {
  const query: Record<string, string> = {};
  if (opts.type) query.type = opts.type;
  if (opts.only_active) query.only_active = 'true';
  if (opts.q) query.q = opts.q;
  return apiFetch<SalesAgent[]>('/sales/agents', {
    accessToken: args.accessToken, tenantId: args.tenantId, query,
  });
}

export async function getAgentApi(args: AuthArgs, id: string): Promise<SalesAgent> {
  return apiFetch<SalesAgent>(`/sales/agents/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createAgentApi(args: AuthArgs, input: CreateAgentInput): Promise<SalesAgent> {
  return apiFetch<SalesAgent>('/sales/agents', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function updateAgentApi(args: AuthArgs, id: string, input: CreateAgentInput): Promise<SalesAgent> {
  return apiFetch<SalesAgent>(`/sales/agents/${id}`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteAgentApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch(`/sales/agents/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ════════════════════════════════════════════════════════════════
// COMMISSION RULES
// ════════════════════════════════════════════════════════════════

export type UpsertRuleInput = {
  scope: RuleScope;
  scope_id?: string | null;
  commission_type: CommissionType;
  rate?: string | null;
  fixed_amount?: string | null;
  base: CommissionBase;
  priority: number;
  is_active: boolean;
  notes?: string;
};

export async function listRulesApi(args: AuthArgs, agentId: string): Promise<CommissionRule[]> {
  return apiFetch<CommissionRule[]>(`/sales/agents/${agentId}/rules`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function upsertRuleApi(
  args: AuthArgs, agentId: string, input: UpsertRuleInput,
): Promise<CommissionRule> {
  return apiFetch<CommissionRule>(`/sales/agents/${agentId}/rules`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteRuleApi(args: AuthArgs, ruleId: string): Promise<void> {
  await apiFetch(`/sales/agents/rules/${ruleId}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ════════════════════════════════════════════════════════════════
// COMMISSIONS
// ════════════════════════════════════════════════════════════════

export async function listCommissionsApi(
  args: AuthArgs,
  opts: {
    status?: CommissionStatus;
    base?: CommissionBase;
    agent_id?: string;
    from_date?: string;
    to_date?: string;
  } = {},
): Promise<Commission[]> {
  const query: Record<string, string> = {};
  if (opts.status) query.status = opts.status;
  if (opts.base) query.base = opts.base;
  if (opts.agent_id) query.agent_id = opts.agent_id;
  if (opts.from_date) query.from_date = opts.from_date;
  if (opts.to_date) query.to_date = opts.to_date;
  return apiFetch<Commission[]>('/sales/commissions', {
    accessToken: args.accessToken, tenantId: args.tenantId, query,
  });
}

export async function getCommissionApi(args: AuthArgs, id: string): Promise<Commission> {
  return apiFetch<Commission>(`/sales/commissions/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function listCommissionsByDocApi(args: AuthArgs, docId: string): Promise<Commission[]> {
  return apiFetch<Commission[]>(`/sales/documents/${docId}/commissions`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function approveCommissionApi(args: AuthArgs, id: string): Promise<Commission> {
  return apiFetch<Commission>(`/sales/commissions/${id}/approve`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function cancelCommissionApi(args: AuthArgs, id: string): Promise<Commission> {
  return apiFetch<Commission>(`/sales/commissions/${id}/cancel`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function markCommissionPaidApi(
  args: AuthArgs, id: string, cashAccountId?: string, paymentJournalId?: string,
): Promise<Commission> {
  return apiFetch<Commission>(`/sales/commissions/${id}/mark-paid`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
    body: {
      payment_journal_id: paymentJournalId ?? null,
      cash_account_id: cashAccountId ?? null,
    },
  });
}

// ════════════════════════════════════════════════════════════════
// ATTRIBUTIONS
// ════════════════════════════════════════════════════════════════

export type CreateAttributionInput = {
  marketer_agent_id: string;
  customer_id: string;
  attributed_at?: string;
  notes?: string;
};

export async function listAttributionsApi(
  args: AuthArgs,
  opts: { marketer_id?: string; customer_id?: string } = {},
): Promise<MarketerAttribution[]> {
  const query: Record<string, string> = {};
  if (opts.marketer_id) query.marketer_id = opts.marketer_id;
  if (opts.customer_id) query.customer_id = opts.customer_id;
  return apiFetch<MarketerAttribution[]>('/sales/attributions', {
    accessToken: args.accessToken, tenantId: args.tenantId, query,
  });
}

export async function createAttributionApi(
  args: AuthArgs, input: CreateAttributionInput,
): Promise<MarketerAttribution> {
  return apiFetch<MarketerAttribution>('/sales/attributions', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function revokeAttributionApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch(`/sales/attributions/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

// ════════════════════════════════════════════════════════════════
// VISITS
// ════════════════════════════════════════════════════════════════

export type CreateVisitInput = {
  agent_id: string;
  customer_id: string;
  visit_date: string;
  visit_time?: string;
  duration_minutes?: number | null;
  outcome: VisitOutcome;
  related_sales_doc_id?: string | null;
  notes?: string;
  location_address?: string;
};

export async function listVisitsApi(
  args: AuthArgs,
  opts: { agent_id?: string; customer_id?: string; outcome?: VisitOutcome; from_date?: string; to_date?: string } = {},
): Promise<VisitLog[]> {
  const query: Record<string, string> = {};
  if (opts.agent_id) query.agent_id = opts.agent_id;
  if (opts.customer_id) query.customer_id = opts.customer_id;
  if (opts.outcome) query.outcome = opts.outcome;
  if (opts.from_date) query.from_date = opts.from_date;
  if (opts.to_date) query.to_date = opts.to_date;
  return apiFetch<VisitLog[]>('/sales/visits', {
    accessToken: args.accessToken, tenantId: args.tenantId, query,
  });
}

export async function createVisitApi(args: AuthArgs, input: CreateVisitInput): Promise<VisitLog> {
  return apiFetch<VisitLog>('/sales/visits', {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function deleteVisitApi(args: AuthArgs, id: string): Promise<void> {
  await apiFetch(`/sales/visits/${id}`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function getAgentVisitStatsApi(
  args: AuthArgs, agentId: string, fromDate?: string, toDate?: string,
): Promise<AgentStats> {
  const query: Record<string, string> = {};
  if (fromDate) query.from_date = fromDate;
  if (toDate) query.to_date = toDate;
  return apiFetch<AgentStats>(`/sales/agents/${agentId}/visit-stats`, {
    accessToken: args.accessToken, tenantId: args.tenantId, query,
  });
}

// ════════════════════════════════════════════════════════════════
// Phase 4: Credentials (admin side)
// ════════════════════════════════════════════════════════════════

export async function getCredentialByAgentApi(
  args: AuthArgs, agentId: string,
): Promise<AgentCredential | null> {
  return apiFetch<AgentCredential | null>(`/sales/agents/${agentId}/credential`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function createCredentialApi(
  args: AuthArgs, agentId: string, input: CreateCredentialInput,
): Promise<AgentCredential> {
  return apiFetch<AgentCredential>(`/sales/agents/${agentId}/credential`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
    body: input,
  });
}

export async function updateCredentialApi(
  args: AuthArgs, agentId: string, input: UpdateCredentialInput,
): Promise<AgentCredential> {
  return apiFetch<AgentCredential>(`/sales/agents/${agentId}/credential`, {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId,
    body: input,
  });
}

export async function deleteCredentialApi(
  args: AuthArgs, agentId: string,
): Promise<void> {
  return apiFetch<void>(`/sales/agents/${agentId}/credential`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function listAgentSessionsApi(
  args: AuthArgs, agentId: string,
): Promise<AgentSession[]> {
  return apiFetch<AgentSession[]>(`/sales/agents/${agentId}/sessions`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function revokeAgentSessionsApi(
  args: AuthArgs, agentId: string,
): Promise<void> {
  return apiFetch<void>(`/sales/agents/${agentId}/sessions`, {
    method: 'DELETE', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}
