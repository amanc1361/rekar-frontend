import { apiFetch } from '@/lib/api/client';

type AuthArgs = { accessToken: string; tenantId: string };
import type {
  MoadianConfig, MoadianSubmission, MoadianSubmissionStatus,
  MoadianSeasonalReport, MoadianVATReturn,
} from '@/types/api';








export async function getSeasonalReportApi(
  args: AuthArgs, range: { from: string; to: string }
): Promise<MoadianSeasonalReport> {
  return apiFetch<MoadianSeasonalReport>('/moadian/seasonal-report', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { from: range.from, to: range.to }, // بازه‌ی تاریخ (ISO، هر دو روز شامل)
  });
}

export async function getVATReturnApi(
  args: AuthArgs, range: { from: string; to: string }
): Promise<MoadianVATReturn> {
  return apiFetch<MoadianVATReturn>('/moadian/vat-return', {
    accessToken: args.accessToken, tenantId: args.tenantId,
    query: { from: range.from, to: range.to }, // بازه‌ی تاریخ (ISO، هر دو روز شامل)
  });
}
