import { apiFetch } from '@/lib/api/client';

type AuthArgs = { accessToken: string; tenantId: string };
import type {
  MoadianConfig, MoadianSubmission, MoadianSubmissionStatus,
  MoadianSeasonalReport, MoadianVATReturn,
} from '@/types/api';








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
