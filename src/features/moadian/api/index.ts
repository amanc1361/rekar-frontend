import { apiFetch } from '@/lib/api/client';

type AuthArgs = { accessToken: string; tenantId: string };
import type {
  MoadianConfig, MoadianSubmission, MoadianSubmissionStatus,
  MoadianSeasonalReport, MoadianVATReturn,
} from '@/types/api';

export async function getMoadianConfigApi(args: AuthArgs): Promise<MoadianConfig> {
  return apiFetch<MoadianConfig>('/moadian/config', {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function saveMoadianConfigApi(args: AuthArgs, input: {
  economic_code: string; taxpayer_id: string; memory_id: string;
  client_id: string; private_key_pem: string;
  org_public_key_pem: string; org_key_id: string;
  environment: 'sandbox' | 'production'; base_url: string; is_active: boolean;
}): Promise<MoadianConfig> {
  return apiFetch<MoadianConfig>('/moadian/config', {
    method: 'PUT', accessToken: args.accessToken, tenantId: args.tenantId, body: input,
  });
}

export async function submitSalesDocApi(args: AuthArgs, salesDocId: string): Promise<MoadianSubmission> {
  return apiFetch<MoadianSubmission>(`/moadian/sales-documents/${salesDocId}/submit`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function getSubmissionBySalesDocApi(args: AuthArgs, salesDocId: string): Promise<MoadianSubmission | null> {
  return apiFetch<MoadianSubmission | null>(`/moadian/sales-documents/${salesDocId}/submission`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function listSubmissionsApi(
  args: AuthArgs,
  opts: { status?: MoadianSubmissionStatus; page?: number; per_page?: number } = {}
): Promise<{ data: MoadianSubmission[]; total: number; page: number; per_page: number }> {
  return apiFetch('/moadian/submissions', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: {
      status: opts.status,
      page: opts.page ? String(opts.page) : undefined,
      per_page: opts.per_page ? String(opts.per_page) : undefined,
    },
  });
}

export async function getSubmissionApi(args: AuthArgs, id: string): Promise<MoadianSubmission> {
  return apiFetch<MoadianSubmission>(`/moadian/submissions/${id}`, {
    accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function inquireSubmissionApi(args: AuthArgs, id: string): Promise<MoadianSubmission> {
  return apiFetch<MoadianSubmission>(`/moadian/submissions/${id}/inquire`, {
    method: 'POST', accessToken: args.accessToken, tenantId: args.tenantId,
  });
}

export async function getSeasonalReportApi(
  args: AuthArgs, year: number, quarter: number
): Promise<MoadianSeasonalReport> {
  return apiFetch<MoadianSeasonalReport>('/moadian/seasonal-report', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { year: String(year), quarter: String(quarter) },
  });
}

export async function getVATReturnApi(
  args: AuthArgs, year: number, quarter: number
): Promise<MoadianVATReturn> {
  return apiFetch<MoadianVATReturn>('/moadian/vat-return', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { year: String(year), quarter: String(quarter) },
  });
}
