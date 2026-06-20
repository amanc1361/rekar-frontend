'use server';

import { getErrorMessage } from '@/lib/api';
import { getAccessToken } from '@/lib/auth/cookies';
import {
  listAgentsApi, getAgentApi, createAgentApi, updateAgentApi, deleteAgentApi,
  listRulesApi, upsertRuleApi, deleteRuleApi,
  listCommissionsApi, getCommissionApi, listCommissionsByDocApi,
  approveCommissionApi, cancelCommissionApi, markCommissionPaidApi,
  listAttributionsApi, createAttributionApi, revokeAttributionApi,
  listVisitsApi, createVisitApi, deleteVisitApi, getAgentVisitStatsApi,
  getCredentialByAgentApi, createCredentialApi, updateCredentialApi, deleteCredentialApi,
  listAgentSessionsApi, revokeAgentSessionsApi,
  type CreateAgentInput, type UpsertRuleInput,
  type CreateAttributionInput, type CreateVisitInput,
} from '../api';
import type {
  SalesAgent, CommissionRule, Commission, MarketerAttribution, VisitLog, AgentStats,
  AgentType, CommissionStatus, CommissionBase, VisitOutcome,
  AgentCredential, AgentSession, CreateCredentialInput, UpdateCredentialInput,
} from '@/types/api';
import type { ActionResult } from '@/features/auth/types';

const noAuth = (): ActionResult<never> => ({ status: 'error', message: 'لطفاً مجدداً وارد شوید' });

// ── Agents ──────────────────────────────────────────────────────

export async function listAgentsAction(
  tenantId: string,
  opts: { type?: AgentType; only_active?: boolean; q?: string } = {},
): Promise<ActionResult<SalesAgent[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await listAgentsApi({ accessToken, tenantId }, opts);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getAgentAction(tenantId: string, id: string): Promise<ActionResult<SalesAgent>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await getAgentApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createAgentAction(
  tenantId: string, input: CreateAgentInput,
): Promise<ActionResult<SalesAgent>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await createAgentApi({ accessToken, tenantId }, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateAgentAction(
  tenantId: string, id: string, input: CreateAgentInput,
): Promise<ActionResult<SalesAgent>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await updateAgentApi({ accessToken, tenantId }, id, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteAgentAction(tenantId: string, id: string): Promise<ActionResult<null>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    await deleteAgentApi({ accessToken, tenantId }, id);
    return { status: 'success', data: null };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Commission Rules ────────────────────────────────────────────

export async function listRulesAction(
  tenantId: string, agentId: string,
): Promise<ActionResult<CommissionRule[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await listRulesApi({ accessToken, tenantId }, agentId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function upsertRuleAction(
  tenantId: string, agentId: string, input: UpsertRuleInput,
): Promise<ActionResult<CommissionRule>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await upsertRuleApi({ accessToken, tenantId }, agentId, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteRuleAction(tenantId: string, ruleId: string): Promise<ActionResult<null>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    await deleteRuleApi({ accessToken, tenantId }, ruleId);
    return { status: 'success', data: null };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Commissions ─────────────────────────────────────────────────

export async function listCommissionsAction(
  tenantId: string,
  opts: {
    status?: CommissionStatus;
    base?: CommissionBase;
    agent_id?: string;
    from_date?: string;
    to_date?: string;
  } = {},
): Promise<ActionResult<Commission[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await listCommissionsApi({ accessToken, tenantId }, opts);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getCommissionAction(tenantId: string, id: string): Promise<ActionResult<Commission>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await getCommissionApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listCommissionsByDocAction(
  tenantId: string, docId: string,
): Promise<ActionResult<Commission[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await listCommissionsByDocApi({ accessToken, tenantId }, docId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function approveCommissionAction(
  tenantId: string, id: string,
): Promise<ActionResult<Commission>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await approveCommissionApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function cancelCommissionAction(
  tenantId: string, id: string,
): Promise<ActionResult<Commission>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await cancelCommissionApi({ accessToken, tenantId }, id);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function markCommissionPaidAction(
  tenantId: string, id: string, cashAccountId?: string, paymentJournalId?: string,
): Promise<ActionResult<Commission>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await markCommissionPaidApi({ accessToken, tenantId }, id, cashAccountId, paymentJournalId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Attributions ────────────────────────────────────────────────

export async function listAttributionsAction(
  tenantId: string,
  opts: { marketer_id?: string; customer_id?: string } = {},
): Promise<ActionResult<MarketerAttribution[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await listAttributionsApi({ accessToken, tenantId }, opts);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createAttributionAction(
  tenantId: string, input: CreateAttributionInput,
): Promise<ActionResult<MarketerAttribution>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await createAttributionApi({ accessToken, tenantId }, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function revokeAttributionAction(
  tenantId: string, id: string,
): Promise<ActionResult<null>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    await revokeAttributionApi({ accessToken, tenantId }, id);
    return { status: 'success', data: null };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ── Visits ──────────────────────────────────────────────────────

export async function listVisitsAction(
  tenantId: string,
  opts: { agent_id?: string; customer_id?: string; outcome?: VisitOutcome; from_date?: string; to_date?: string } = {},
): Promise<ActionResult<VisitLog[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await listVisitsApi({ accessToken, tenantId }, opts);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createVisitAction(
  tenantId: string, input: CreateVisitInput,
): Promise<ActionResult<VisitLog>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await createVisitApi({ accessToken, tenantId }, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteVisitAction(tenantId: string, id: string): Promise<ActionResult<null>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    await deleteVisitApi({ accessToken, tenantId }, id);
    return { status: 'success', data: null };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getAgentVisitStatsAction(
  tenantId: string, agentId: string, fromDate?: string, toDate?: string,
): Promise<ActionResult<AgentStats>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await getAgentVisitStatsApi({ accessToken, tenantId }, agentId, fromDate, toDate);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// ════════════════════════════════════════════════════════════════
// Phase 4: Visitor Credentials (admin side)
// ════════════════════════════════════════════════════════════════

export async function getCredentialByAgentAction(
  tenantId: string, agentId: string,
): Promise<ActionResult<AgentCredential | null>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await getCredentialByAgentApi({ accessToken, tenantId }, agentId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function createCredentialAction(
  tenantId: string, agentId: string, input: CreateCredentialInput,
): Promise<ActionResult<AgentCredential>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await createCredentialApi({ accessToken, tenantId }, agentId, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function updateCredentialAction(
  tenantId: string, agentId: string, input: UpdateCredentialInput,
): Promise<ActionResult<AgentCredential>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await updateCredentialApi({ accessToken, tenantId }, agentId, input);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteCredentialAction(
  tenantId: string, agentId: string,
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    await deleteCredentialApi({ accessToken, tenantId }, agentId);
    return { status: 'success', data: undefined as void };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function listAgentSessionsAction(
  tenantId: string, agentId: string,
): Promise<ActionResult<AgentSession[]>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    const data = await listAgentSessionsApi({ accessToken, tenantId }, agentId);
    return { status: 'success', data };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function revokeAgentSessionsAction(
  tenantId: string, agentId: string,
): Promise<ActionResult<void>> {
  const accessToken = await getAccessToken();
  if (!accessToken) return noAuth();
  try {
    await revokeAgentSessionsApi({ accessToken, tenantId }, agentId);
    return { status: 'success', data: undefined as void };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
