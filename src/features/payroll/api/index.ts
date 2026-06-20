import { apiFetch } from '@/lib/api';
import type {
  Department, Position, Employee, ListResult,
  CreateDepartmentInput, UpdateDepartmentInput,
  CreatePositionInput, UpdatePositionInput,
  CreateEmployeeInput, UpdateEmployeeInput, TerminateEmployeeInput,
  PayrollSettings, UpdatePayrollSettingsInput,
} from '../types';

// ── Departments ──────────────────────────────────────────────────

export function listDepartmentsApi(accessToken: string, tenantId: string, includeInactive = false) {
  return apiFetch<Department[]>('/payroll/departments', {
    accessToken, tenantId,
    query: includeInactive ? { include_inactive: 'true' } : undefined,
  });
}

export function getDepartmentApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<Department>(`/payroll/departments/${id}`, { accessToken, tenantId });
}

export function createDepartmentApi(accessToken: string, tenantId: string, input: CreateDepartmentInput) {
  return apiFetch<Department>('/payroll/departments', { accessToken, tenantId, method: 'POST', body: input });
}

export function updateDepartmentApi(accessToken: string, tenantId: string, id: string, input: UpdateDepartmentInput) {
  return apiFetch<Department>(`/payroll/departments/${id}`, { accessToken, tenantId, method: 'PUT', body: input });
}

export function deleteDepartmentApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ deleted: boolean }>(`/payroll/departments/${id}`, { accessToken, tenantId, method: 'DELETE' });
}

// ── Positions ────────────────────────────────────────────────────

export function listPositionsApi(accessToken: string, tenantId: string, includeInactive = false) {
  return apiFetch<Position[]>('/payroll/positions', {
    accessToken, tenantId,
    query: includeInactive ? { include_inactive: 'true' } : undefined,
  });
}

export function getPositionApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<Position>(`/payroll/positions/${id}`, { accessToken, tenantId });
}

export function createPositionApi(accessToken: string, tenantId: string, input: CreatePositionInput) {
  return apiFetch<Position>('/payroll/positions', { accessToken, tenantId, method: 'POST', body: input });
}

export function updatePositionApi(accessToken: string, tenantId: string, id: string, input: UpdatePositionInput) {
  return apiFetch<Position>(`/payroll/positions/${id}`, { accessToken, tenantId, method: 'PUT', body: input });
}

export function deletePositionApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ deleted: boolean }>(`/payroll/positions/${id}`, { accessToken, tenantId, method: 'DELETE' });
}

// ── Employees ────────────────────────────────────────────────────

export function listEmployeesApi(
  accessToken: string,
  tenantId: string,
  query?: { status?: string; department_id?: string; search?: string; page?: number; per_page?: number },
) {
  const q: Record<string, string | number | undefined> = {};
  if (query?.status) q.status = query.status;
  if (query?.department_id) q.department_id = query.department_id;
  if (query?.search) q.search = query.search;
  if (query?.page) q.page = query.page;
  if (query?.per_page) q.per_page = query.per_page;
  return apiFetch<ListResult<Employee>>('/payroll/employees', { accessToken, tenantId, query: q });
}

export function getEmployeeApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<Employee>(`/payroll/employees/${id}`, { accessToken, tenantId });
}

export function createEmployeeApi(accessToken: string, tenantId: string, input: CreateEmployeeInput) {
  return apiFetch<Employee>('/payroll/employees', { accessToken, tenantId, method: 'POST', body: input });
}

export function updateEmployeeApi(accessToken: string, tenantId: string, id: string, input: UpdateEmployeeInput) {
  return apiFetch<Employee>(`/payroll/employees/${id}`, { accessToken, tenantId, method: 'PUT', body: input });
}

export function terminateEmployeeApi(accessToken: string, tenantId: string, id: string, input: TerminateEmployeeInput) {
  return apiFetch<{ status: string }>(`/payroll/employees/${id}/terminate`, {
    accessToken, tenantId, method: 'POST', body: input,
  });
}

export function activateEmployeeApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/payroll/employees/${id}/activate`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function deactivateEmployeeApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/payroll/employees/${id}/deactivate`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function deleteEmployeeApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ deleted: boolean }>(`/payroll/employees/${id}`, { accessToken, tenantId, method: 'DELETE' });
}

// ── Settings ─────────────────────────────────────────────────────

export function getSettingsApi(accessToken: string, tenantId: string, year?: number) {
  return apiFetch<PayrollSettings>('/payroll/settings', {
    accessToken, tenantId,
    query: year ? { year } : undefined,
  });
}

export function listSettingsApi(accessToken: string, tenantId: string) {
  return apiFetch<PayrollSettings[]>('/payroll/settings/list', { accessToken, tenantId });
}

export function saveSettingsApi(accessToken: string, tenantId: string, year: number, input: UpdatePayrollSettingsInput) {
  return apiFetch<PayrollSettings>(`/payroll/settings/${year}`, {
    accessToken, tenantId, method: 'PUT', body: input,
  });
}

// ── Contracts ────────────────────────────────────────────────────

import type {
  EmploymentContract, CreateContractInput, UpdateContractInput,
} from '../types';

export function listContractsApi(
  accessToken: string,
  tenantId: string,
  query?: { employee_id?: string; type?: string; only_active?: boolean; search?: string; page?: number; per_page?: number },
) {
  const q: Record<string, string | number | undefined> = {};
  if (query?.employee_id) q.employee_id = query.employee_id;
  if (query?.type) q.type = query.type;
  if (query?.only_active) q.only_active = 'true';
  if (query?.search) q.search = query.search;
  if (query?.page) q.page = query.page;
  if (query?.per_page) q.per_page = query.per_page;
  return apiFetch<ListResult<EmploymentContract>>('/payroll/contracts', { accessToken, tenantId, query: q });
}

export function listContractsByEmployeeApi(accessToken: string, tenantId: string, employeeId: string) {
  return apiFetch<EmploymentContract[]>(`/payroll/employees/${employeeId}/contracts`, { accessToken, tenantId });
}

export function getContractApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<EmploymentContract>(`/payroll/contracts/${id}`, { accessToken, tenantId });
}

export function createContractApi(accessToken: string, tenantId: string, input: CreateContractInput) {
  return apiFetch<EmploymentContract>('/payroll/contracts', { accessToken, tenantId, method: 'POST', body: input });
}

export function updateContractApi(accessToken: string, tenantId: string, id: string, input: UpdateContractInput) {
  return apiFetch<EmploymentContract>(`/payroll/contracts/${id}`, { accessToken, tenantId, method: 'PUT', body: input });
}

export function activateContractApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ active: boolean }>(`/payroll/contracts/${id}/activate`, { accessToken, tenantId, method: 'POST' });
}

export function deactivateContractApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ active: boolean }>(`/payroll/contracts/${id}/deactivate`, { accessToken, tenantId, method: 'POST' });
}

export function deleteContractApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ deleted: boolean }>(`/payroll/contracts/${id}`, { accessToken, tenantId, method: 'DELETE' });
}

// ── Calculator ───────────────────────────────────────────────────

import type { CalculatorPreviewInput, CalculatorPreviewResult } from '../types';

export function previewCalculationApi(
  accessToken: string,
  tenantId: string,
  input: CalculatorPreviewInput,
) {
  return apiFetch<CalculatorPreviewResult>('/payroll/calculator/preview', {
    accessToken, tenantId, method: 'POST', body: input,
  });
}

// ── Periods ──────────────────────────────────────────────────────

import type {
  PayrollPeriod, CreatePeriodInput, UpdatePeriodInput,
  PayrollSlip, CreateSlipInput, UpdateSlipInput, PaySlipInput,
  BatchCalculateResult, PayrollSlipStatus,
} from '../types';

export function listPeriodsApi(
  accessToken: string,
  tenantId: string,
  query?: { year?: number; status?: string; page?: number; per_page?: number },
) {
  const q: Record<string, string | number | undefined> = {};
  if (query?.year) q.year = query.year;
  if (query?.status) q.status = query.status;
  if (query?.page) q.page = query.page;
  if (query?.per_page) q.per_page = query.per_page;
  return apiFetch<ListResult<PayrollPeriod>>('/payroll/periods', { accessToken, tenantId, query: q });
}

export function getPeriodApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<PayrollPeriod>(`/payroll/periods/${id}`, { accessToken, tenantId });
}

export function createPeriodApi(accessToken: string, tenantId: string, input: CreatePeriodInput) {
  return apiFetch<PayrollPeriod>('/payroll/periods', { accessToken, tenantId, method: 'POST', body: input });
}

export function updatePeriodApi(accessToken: string, tenantId: string, id: string, input: UpdatePeriodInput) {
  return apiFetch<PayrollPeriod>(`/payroll/periods/${id}`, { accessToken, tenantId, method: 'PUT', body: input });
}

export function deletePeriodApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ deleted: boolean }>(`/payroll/periods/${id}`, { accessToken, tenantId, method: 'DELETE' });
}

export function batchCalculatePeriodApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<BatchCalculateResult>(`/payroll/periods/${id}/calculate`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function finalizePeriodApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/payroll/periods/${id}/finalize`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function reopenPeriodApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/payroll/periods/${id}/reopen`, {
    accessToken, tenantId, method: 'POST',
  });
}

// ── Slips ────────────────────────────────────────────────────────

export function listSlipsApi(
  accessToken: string,
  tenantId: string,
  query?: { period_id?: string; employee_id?: string; status?: PayrollSlipStatus; search?: string; page?: number; per_page?: number },
) {
  const q: Record<string, string | number | undefined> = {};
  if (query?.period_id) q.period_id = query.period_id;
  if (query?.employee_id) q.employee_id = query.employee_id;
  if (query?.status) q.status = query.status;
  if (query?.search) q.search = query.search;
  if (query?.page) q.page = query.page;
  if (query?.per_page) q.per_page = query.per_page;
  return apiFetch<ListResult<PayrollSlip>>('/payroll/slips', { accessToken, tenantId, query: q });
}

export function listSlipsByPeriodApi(accessToken: string, tenantId: string, periodId: string) {
  return apiFetch<PayrollSlip[]>(`/payroll/periods/${periodId}/slips`, { accessToken, tenantId });
}

export function getSlipApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<PayrollSlip>(`/payroll/slips/${id}`, { accessToken, tenantId });
}

export function createSlipApi(accessToken: string, tenantId: string, input: CreateSlipInput) {
  return apiFetch<PayrollSlip>('/payroll/slips', { accessToken, tenantId, method: 'POST', body: input });
}

export function updateSlipApi(accessToken: string, tenantId: string, id: string, input: UpdateSlipInput) {
  return apiFetch<PayrollSlip>(`/payroll/slips/${id}`, { accessToken, tenantId, method: 'PUT', body: input });
}

export function deleteSlipApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ deleted: boolean }>(`/payroll/slips/${id}`, { accessToken, tenantId, method: 'DELETE' });
}

export function paySlipApi(accessToken: string, tenantId: string, id: string, input: PaySlipInput) {
  return apiFetch<{ status: string }>(`/payroll/slips/${id}/pay`, {
    accessToken, tenantId, method: 'POST', body: input,
  });
}

// ── Loans ────────────────────────────────────────────────────────

import type {
  Loan, CreateLoanInput, UpdateLoanInput, LoanStatus,
} from '../types';

export function listLoansApi(
  accessToken: string,
  tenantId: string,
  query?: { employee_id?: string; status?: LoanStatus; page?: number; per_page?: number },
) {
  const q: Record<string, string | number | undefined> = {};
  if (query?.employee_id) q.employee_id = query.employee_id;
  if (query?.status) q.status = query.status;
  if (query?.page) q.page = query.page;
  if (query?.per_page) q.per_page = query.per_page;
  return apiFetch<ListResult<Loan>>('/payroll/loans', { accessToken, tenantId, query: q });
}

export function getLoanApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<Loan>(`/payroll/loans/${id}`, { accessToken, tenantId });
}

export function createLoanApi(accessToken: string, tenantId: string, input: CreateLoanInput) {
  return apiFetch<Loan>('/payroll/loans', { accessToken, tenantId, method: 'POST', body: input });
}

export function updateLoanApi(accessToken: string, tenantId: string, id: string, input: UpdateLoanInput) {
  return apiFetch<Loan>(`/payroll/loans/${id}`, { accessToken, tenantId, method: 'PUT', body: input });
}

export function cancelLoanApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ status: string }>(`/payroll/loans/${id}/cancel`, {
    accessToken, tenantId, method: 'POST',
  });
}

export function deleteLoanApi(accessToken: string, tenantId: string, id: string) {
  return apiFetch<{ deleted: boolean }>(`/payroll/loans/${id}`, { accessToken, tenantId, method: 'DELETE' });
}

// ── Reports ──────────────────────────────────────────────────────

import type {
  PeriodSummaryRow, AnnualSummaryRow, InsuranceReportRow, TaxReportRow, BankPaymentRow,
} from '../types';

export function reportPeriodSummaryApi(accessToken: string, tenantId: string, periodId: string) {
  return apiFetch<PeriodSummaryRow[]>(`/payroll/reports/periods/${periodId}/summary`, { accessToken, tenantId });
}

export function reportAnnualSummaryApi(accessToken: string, tenantId: string, year: number) {
  return apiFetch<{ year: number; data: AnnualSummaryRow[] }>(
    `/payroll/reports/annual`,
    { accessToken, tenantId, query: { year } },
  );
}

export function reportInsuranceApi(accessToken: string, tenantId: string, periodId: string) {
  return apiFetch<InsuranceReportRow[]>(`/payroll/reports/periods/${periodId}/insurance`, { accessToken, tenantId });
}

export function reportTaxApi(accessToken: string, tenantId: string, periodId: string) {
  return apiFetch<TaxReportRow[]>(`/payroll/reports/periods/${periodId}/tax`, { accessToken, tenantId });
}

export function reportBankPaymentApi(accessToken: string, tenantId: string, periodId: string) {
  return apiFetch<BankPaymentRow[]>(`/payroll/reports/periods/${periodId}/bank-payment`, { accessToken, tenantId });
}
