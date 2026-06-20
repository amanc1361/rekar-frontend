'use server';

import { getAccessToken } from '@/lib/auth/cookies';
import { getErrorMessage } from '@/lib/api';
import type {
  Department, Position, Employee, ListResult,
  CreateDepartmentInput, UpdateDepartmentInput,
  CreatePositionInput, UpdatePositionInput,
  CreateEmployeeInput, UpdateEmployeeInput, TerminateEmployeeInput,
  PayrollSettings, UpdatePayrollSettingsInput,
} from '../types';
import {
  listDepartmentsApi, getDepartmentApi, createDepartmentApi, updateDepartmentApi, deleteDepartmentApi,
  listPositionsApi, getPositionApi, createPositionApi, updatePositionApi, deletePositionApi,
  listEmployeesApi, getEmployeeApi, createEmployeeApi, updateEmployeeApi,
  terminateEmployeeApi, activateEmployeeApi, deactivateEmployeeApi, deleteEmployeeApi,
  getSettingsApi, listSettingsApi, saveSettingsApi,
} from '../api';

type R<T> = { status: 'success'; data: T } | { status: 'error'; message: string };

async function withAuth<T>(fn: (token: string) => Promise<T>): Promise<R<T>> {
  const token = await getAccessToken();
  if (!token) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    return { status: 'success', data: await fn(token) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

// Departments
export async function listDepartmentsAction(tenantId: string, includeInactive = false): Promise<R<Department[]>> {
  return withAuth((t) => listDepartmentsApi(t, tenantId, includeInactive));
}
export async function getDepartmentAction(tenantId: string, id: string): Promise<R<Department>> {
  return withAuth((t) => getDepartmentApi(t, tenantId, id));
}
export async function createDepartmentAction(tenantId: string, input: CreateDepartmentInput): Promise<R<Department>> {
  return withAuth((t) => createDepartmentApi(t, tenantId, input));
}
export async function updateDepartmentAction(tenantId: string, id: string, input: UpdateDepartmentInput): Promise<R<Department>> {
  return withAuth((t) => updateDepartmentApi(t, tenantId, id, input));
}
export async function deleteDepartmentAction(tenantId: string, id: string): Promise<R<{ deleted: boolean }>> {
  return withAuth((t) => deleteDepartmentApi(t, tenantId, id));
}

// Positions
export async function listPositionsAction(tenantId: string, includeInactive = false): Promise<R<Position[]>> {
  return withAuth((t) => listPositionsApi(t, tenantId, includeInactive));
}
export async function getPositionAction(tenantId: string, id: string): Promise<R<Position>> {
  return withAuth((t) => getPositionApi(t, tenantId, id));
}
export async function createPositionAction(tenantId: string, input: CreatePositionInput): Promise<R<Position>> {
  return withAuth((t) => createPositionApi(t, tenantId, input));
}
export async function updatePositionAction(tenantId: string, id: string, input: UpdatePositionInput): Promise<R<Position>> {
  return withAuth((t) => updatePositionApi(t, tenantId, id, input));
}
export async function deletePositionAction(tenantId: string, id: string): Promise<R<{ deleted: boolean }>> {
  return withAuth((t) => deletePositionApi(t, tenantId, id));
}

// Employees
export async function listEmployeesAction(
  tenantId: string,
  query?: { status?: string; department_id?: string; search?: string; page?: number; per_page?: number },
): Promise<R<ListResult<Employee>>> {
  return withAuth((t) => listEmployeesApi(t, tenantId, query));
}
export async function getEmployeeAction(tenantId: string, id: string): Promise<R<Employee>> {
  return withAuth((t) => getEmployeeApi(t, tenantId, id));
}
export async function createEmployeeAction(tenantId: string, input: CreateEmployeeInput): Promise<R<Employee>> {
  return withAuth((t) => createEmployeeApi(t, tenantId, input));
}
export async function updateEmployeeAction(tenantId: string, id: string, input: UpdateEmployeeInput): Promise<R<Employee>> {
  return withAuth((t) => updateEmployeeApi(t, tenantId, id, input));
}
export async function terminateEmployeeAction(tenantId: string, id: string, input: TerminateEmployeeInput): Promise<R<{ status: string }>> {
  return withAuth((t) => terminateEmployeeApi(t, tenantId, id, input));
}
export async function activateEmployeeAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => activateEmployeeApi(t, tenantId, id));
}
export async function deactivateEmployeeAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => deactivateEmployeeApi(t, tenantId, id));
}
export async function deleteEmployeeAction(tenantId: string, id: string): Promise<R<{ deleted: boolean }>> {
  return withAuth((t) => deleteEmployeeApi(t, tenantId, id));
}

// Settings
export async function getSettingsAction(tenantId: string, year?: number): Promise<R<PayrollSettings>> {
  return withAuth((t) => getSettingsApi(t, tenantId, year));
}
export async function listSettingsAction(tenantId: string): Promise<R<PayrollSettings[]>> {
  return withAuth((t) => listSettingsApi(t, tenantId));
}
export async function saveSettingsAction(tenantId: string, year: number, input: UpdatePayrollSettingsInput): Promise<R<PayrollSettings>> {
  return withAuth((t) => saveSettingsApi(t, tenantId, year, input));
}

// ── Contracts ────────────────────────────────────────────────────

import type {
  EmploymentContract, CreateContractInput, UpdateContractInput,
} from '../types';
import {
  listContractsApi, listContractsByEmployeeApi, getContractApi,
  createContractApi, updateContractApi,
  activateContractApi, deactivateContractApi, deleteContractApi,
} from '../api';

export async function listContractsAction(
  tenantId: string,
  query?: { employee_id?: string; type?: string; only_active?: boolean; search?: string; page?: number; per_page?: number },
): Promise<R<ListResult<EmploymentContract>>> {
  return withAuth((t) => listContractsApi(t, tenantId, query));
}

export async function listContractsByEmployeeAction(tenantId: string, employeeId: string): Promise<R<EmploymentContract[]>> {
  return withAuth((t) => listContractsByEmployeeApi(t, tenantId, employeeId));
}

export async function getContractAction(tenantId: string, id: string): Promise<R<EmploymentContract>> {
  return withAuth((t) => getContractApi(t, tenantId, id));
}

export async function createContractAction(tenantId: string, input: CreateContractInput): Promise<R<EmploymentContract>> {
  return withAuth((t) => createContractApi(t, tenantId, input));
}

export async function updateContractAction(tenantId: string, id: string, input: UpdateContractInput): Promise<R<EmploymentContract>> {
  return withAuth((t) => updateContractApi(t, tenantId, id, input));
}

export async function activateContractAction(tenantId: string, id: string): Promise<R<{ active: boolean }>> {
  return withAuth((t) => activateContractApi(t, tenantId, id));
}

export async function deactivateContractAction(tenantId: string, id: string): Promise<R<{ active: boolean }>> {
  return withAuth((t) => deactivateContractApi(t, tenantId, id));
}

export async function deleteContractAction(tenantId: string, id: string): Promise<R<{ deleted: boolean }>> {
  return withAuth((t) => deleteContractApi(t, tenantId, id));
}

// ── Calculator ───────────────────────────────────────────────────

import type { CalculatorPreviewInput, CalculatorPreviewResult } from '../types';
import { previewCalculationApi } from '../api';

export async function previewCalculationAction(
  tenantId: string,
  input: CalculatorPreviewInput,
): Promise<R<CalculatorPreviewResult>> {
  return withAuth((t) => previewCalculationApi(t, tenantId, input));
}

// ── Periods ──────────────────────────────────────────────────────

import type {
  PayrollPeriod, CreatePeriodInput, UpdatePeriodInput,
  PayrollSlip, CreateSlipInput, UpdateSlipInput, PaySlipInput,
  BatchCalculateResult, PayrollSlipStatus,
} from '../types';
import {
  listPeriodsApi, getPeriodApi, createPeriodApi, updatePeriodApi, deletePeriodApi,
  batchCalculatePeriodApi, finalizePeriodApi, reopenPeriodApi,
  listSlipsApi, listSlipsByPeriodApi, getSlipApi,
  createSlipApi, updateSlipApi, deleteSlipApi, paySlipApi,
} from '../api';

export async function listPeriodsAction(
  tenantId: string,
  query?: { year?: number; status?: string; page?: number; per_page?: number },
): Promise<R<ListResult<PayrollPeriod>>> {
  return withAuth((t) => listPeriodsApi(t, tenantId, query));
}

export async function getPeriodAction(tenantId: string, id: string): Promise<R<PayrollPeriod>> {
  return withAuth((t) => getPeriodApi(t, tenantId, id));
}

export async function createPeriodAction(tenantId: string, input: CreatePeriodInput): Promise<R<PayrollPeriod>> {
  return withAuth((t) => createPeriodApi(t, tenantId, input));
}

export async function updatePeriodAction(tenantId: string, id: string, input: UpdatePeriodInput): Promise<R<PayrollPeriod>> {
  return withAuth((t) => updatePeriodApi(t, tenantId, id, input));
}

export async function deletePeriodAction(tenantId: string, id: string): Promise<R<{ deleted: boolean }>> {
  return withAuth((t) => deletePeriodApi(t, tenantId, id));
}

export async function batchCalculatePeriodAction(tenantId: string, id: string): Promise<R<BatchCalculateResult>> {
  return withAuth((t) => batchCalculatePeriodApi(t, tenantId, id));
}

export async function finalizePeriodAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => finalizePeriodApi(t, tenantId, id));
}

export async function reopenPeriodAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => reopenPeriodApi(t, tenantId, id));
}

// ── Slips ────────────────────────────────────────────────────────

export async function listSlipsAction(
  tenantId: string,
  query?: { period_id?: string; employee_id?: string; status?: PayrollSlipStatus; search?: string; page?: number; per_page?: number },
): Promise<R<ListResult<PayrollSlip>>> {
  return withAuth((t) => listSlipsApi(t, tenantId, query));
}

export async function listSlipsByPeriodAction(tenantId: string, periodId: string): Promise<R<PayrollSlip[]>> {
  return withAuth((t) => listSlipsByPeriodApi(t, tenantId, periodId));
}

export async function getSlipAction(tenantId: string, id: string): Promise<R<PayrollSlip>> {
  return withAuth((t) => getSlipApi(t, tenantId, id));
}

export async function createSlipAction(tenantId: string, input: CreateSlipInput): Promise<R<PayrollSlip>> {
  return withAuth((t) => createSlipApi(t, tenantId, input));
}

export async function updateSlipAction(tenantId: string, id: string, input: UpdateSlipInput): Promise<R<PayrollSlip>> {
  return withAuth((t) => updateSlipApi(t, tenantId, id, input));
}

export async function deleteSlipAction(tenantId: string, id: string): Promise<R<{ deleted: boolean }>> {
  return withAuth((t) => deleteSlipApi(t, tenantId, id));
}

export async function paySlipAction(tenantId: string, id: string, input: PaySlipInput): Promise<R<{ status: string }>> {
  return withAuth((t) => paySlipApi(t, tenantId, id, input));
}

// ── Loans ────────────────────────────────────────────────────────

import type {
  Loan, CreateLoanInput, UpdateLoanInput, LoanStatus,
} from '../types';
import {
  listLoansApi, getLoanApi, createLoanApi, updateLoanApi,
  cancelLoanApi, deleteLoanApi,
} from '../api';

export async function listLoansAction(
  tenantId: string,
  query?: { employee_id?: string; status?: LoanStatus; page?: number; per_page?: number },
): Promise<R<ListResult<Loan>>> {
  return withAuth((t) => listLoansApi(t, tenantId, query));
}

export async function getLoanAction(tenantId: string, id: string): Promise<R<Loan>> {
  return withAuth((t) => getLoanApi(t, tenantId, id));
}

export async function createLoanAction(tenantId: string, input: CreateLoanInput): Promise<R<Loan>> {
  return withAuth((t) => createLoanApi(t, tenantId, input));
}

export async function updateLoanAction(tenantId: string, id: string, input: UpdateLoanInput): Promise<R<Loan>> {
  return withAuth((t) => updateLoanApi(t, tenantId, id, input));
}

export async function cancelLoanAction(tenantId: string, id: string): Promise<R<{ status: string }>> {
  return withAuth((t) => cancelLoanApi(t, tenantId, id));
}

export async function deleteLoanAction(tenantId: string, id: string): Promise<R<{ deleted: boolean }>> {
  return withAuth((t) => deleteLoanApi(t, tenantId, id));
}

// ── Reports ──────────────────────────────────────────────────────

import type {
  PeriodSummaryRow, AnnualSummaryRow, InsuranceReportRow, TaxReportRow, BankPaymentRow,
} from '../types';
import {
  reportPeriodSummaryApi, reportAnnualSummaryApi, reportInsuranceApi,
  reportTaxApi, reportBankPaymentApi,
} from '../api';

export async function reportPeriodSummaryAction(tenantId: string, periodId: string): Promise<R<PeriodSummaryRow[]>> {
  return withAuth((t) => reportPeriodSummaryApi(t, tenantId, periodId));
}

export async function reportAnnualSummaryAction(tenantId: string, year: number): Promise<R<{ year: number; data: AnnualSummaryRow[] }>> {
  return withAuth((t) => reportAnnualSummaryApi(t, tenantId, year));
}

export async function reportInsuranceAction(tenantId: string, periodId: string): Promise<R<InsuranceReportRow[]>> {
  return withAuth((t) => reportInsuranceApi(t, tenantId, periodId));
}

export async function reportTaxAction(tenantId: string, periodId: string): Promise<R<TaxReportRow[]>> {
  return withAuth((t) => reportTaxApi(t, tenantId, periodId));
}

export async function reportBankPaymentAction(tenantId: string, periodId: string): Promise<R<BankPaymentRow[]>> {
  return withAuth((t) => reportBankPaymentApi(t, tenantId, periodId));
}
