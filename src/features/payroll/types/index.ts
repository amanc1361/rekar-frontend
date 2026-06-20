export type EmployeeGender = 'male' | 'female';
export type MaritalStatus = 'single' | 'married' | 'divorced' | 'widowed';
export type EmployeeStatus = 'active' | 'inactive' | 'terminated';

export type Department = {
  id: string;
  code: string;
  name: string;
  description: string;
  is_active: boolean;
  created_at: string;
};

export type Position = {
  id: string;
  code: string;
  title: string;
  department_id: string | null;
  department_name: string;
  description: string;
  is_active: boolean;
  created_at: string;
};

export type Employee = {
  id: string;
  personnel_code: string;
  national_id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  father_name: string;
  birth_date: string | null;
  gender: EmployeeGender | null;
  marital_status: MaritalStatus | null;
  dependent_count: number;
  child_count: number;
  phone: string;
  email: string;
  address: string;
  bank_name: string;
  bank_account_no: string;
  bank_sheba: string;
  insurance_no: string;
  tax_file_no: string;
  hire_date: string;
  termination_date: string | null;
  termination_reason: string;
  status: EmployeeStatus;
  department_id: string | null;
  department_name: string;
  position_id: string | null;
  position_title: string;
  notes: string;
  created_at: string;
};

export type CreateDepartmentInput = {
  code: string;
  name: string;
  description?: string;
  is_active: boolean;
};

export type UpdateDepartmentInput = {
  name: string;
  description?: string;
  is_active: boolean;
};

export type CreatePositionInput = {
  code: string;
  title: string;
  department_id?: string;
  description?: string;
  is_active: boolean;
};

export type UpdatePositionInput = {
  title: string;
  department_id?: string;
  description?: string;
  is_active: boolean;
};

export type CreateEmployeeInput = {
  personnel_code?: string;
  national_id: string;
  first_name: string;
  last_name: string;
  father_name?: string;
  birth_date?: string;
  gender?: EmployeeGender;
  marital_status?: MaritalStatus;
  dependent_count?: number;
  child_count?: number;
  phone?: string;
  email?: string;
  address?: string;
  bank_name?: string;
  bank_account_no?: string;
  bank_sheba?: string;
  insurance_no?: string;
  tax_file_no?: string;
  hire_date: string;
  department_id?: string;
  position_id?: string;
  notes?: string;
};

export type UpdateEmployeeInput = Omit<CreateEmployeeInput, 'personnel_code' | 'national_id' | 'hire_date'>;

export type TerminateEmployeeInput = {
  termination_date: string;
  termination_reason?: string;
};

// ── Settings ───────────────────────────────────────────────────

export type TaxBracket = {
  up_to_amount: string;
  rate: string;
};

export type PayrollSettings = {
  id: string;
  year_jalali: number;
  minimum_wage_monthly: string;
  minimum_housing: string;
  minimum_food: string;
  child_allowance_default: string;
  insurance_employee_rate: string;
  insurance_employer_rate: string;
  unemployment_rate: string;
  tax_exemption_monthly: string;
  tax_brackets: TaxBracket[];
  overtime_rate_multiplier: string;
  salary_expense_account_id: string | null;
  employer_insurance_account_id: string | null;
  salary_payable_account_id: string | null;
  insurance_payable_account_id: string | null;
  tax_payable_account_id: string | null;
  loan_receivable_account_id: string | null;
};

export type UpdatePayrollSettingsInput = {
  minimum_wage_monthly: string;
  minimum_housing: string;
  minimum_food: string;
  child_allowance_default: string;
  insurance_employee_rate: string;
  insurance_employer_rate: string;
  unemployment_rate: string;
  tax_exemption_monthly: string;
  tax_brackets: TaxBracket[];
  overtime_rate_multiplier: string;
  salary_expense_account_id?: string;
  employer_insurance_account_id?: string;
  salary_payable_account_id?: string;
  insurance_payable_account_id?: string;
  tax_payable_account_id?: string;
  loan_receivable_account_id?: string;
};

export type ListResult<T> = { data: T[]; total: number };

// ── Contracts ────────────────────────────────────────────────────

export type ContractType = 'permanent' | 'temporary' | 'project' | 'hourly';

export type OtherAllowance = {
  title: string;
  amount: string;
};

export type EmploymentContract = {
  id: string;
  employee_id: string;
  employee_name: string;
  employee_personnel_code: string;
  contract_no: string;
  contract_type: ContractType;
  position_id: string | null;
  position_title: string;
  start_date: string;
  end_date: string | null;
  working_days_per_month: number;
  working_hours_per_day: string;
  base_salary: string;
  housing_allowance: string;
  food_allowance: string;
  child_allowance_per_child: string;
  transportation_allowance: string;
  other_allowances: OtherAllowance[];
  total_monthly_allowances: string;
  insurance_includes: boolean;
  tax_includes: boolean;
  is_active: boolean;
  notes: string;
  created_at: string;
};

export type CreateContractInput = {
  employee_id: string;
  contract_no?: string;
  contract_type: ContractType;
  position_id?: string;
  start_date: string;
  end_date?: string;
  working_days_per_month: number;
  working_hours_per_day: string;
  base_salary: string;
  housing_allowance: string;
  food_allowance: string;
  child_allowance_per_child: string;
  transportation_allowance: string;
  other_allowances: OtherAllowance[];
  insurance_includes: boolean;
  tax_includes: boolean;
  is_active: boolean;
  notes?: string;
};

export type UpdateContractInput = Omit<CreateContractInput, 'employee_id' | 'contract_no'>;

// ── Calculator ───────────────────────────────────────────────────

export type CalculatorPreviewInput = {
  employee_id: string;
  contract_id?: string;
  year?: number;
  working_days: string;
  vacation_days: string;
  sick_days: string;
  unpaid_leave_days: string;
  overtime_hours: string;
  bonus: string;
  loan_deduction: string;
  advance_deduction: string;
  other_deductions: string;
};

export type CalculatorPreviewResult = {
  // context
  employee_id: string;
  employee_name: string;
  employee_personnel_code: string;
  contract_id: string;
  contract_no: string;

  // days
  working_days: string;
  payable_days: string;
  overtime_hours: string;

  // earnings
  base_salary_actual: string;
  housing_allowance: string;
  food_allowance: string;
  child_allowance: string;
  transportation_allowance: string;
  other_allowances_total: string;
  overtime_amount: string;
  bonus: string;
  total_earnings: string;

  // intermediate
  hourly_rate: string;
  insurance_base: string;
  taxable_income: string;

  // deductions
  insurance_employee_share: string;
  insurance_employer_share: string;
  unemployment_insurance: string;
  tax: string;
  loan_deduction: string;
  advance_deduction: string;
  other_deductions: string;
  total_deductions: string;

  // final
  net_payable: string;
};

// ── Periods ──────────────────────────────────────────────────────

export type PayrollPeriodStatus = 'open' | 'calculated' | 'finalized';

export type PayrollPeriod = {
  id: string;
  year_jalali: number;
  month_jalali: number;
  period_no: string;
  start_date: string;
  end_date: string;
  status: PayrollPeriodStatus;
  journal_entry_id: string | null;
  finalized_at: string | null;
  notes: string;
  slip_count: number;
  total_net_payable: string;
  total_earnings: string;
  total_deductions: string;
  created_at: string;
};

export type CreatePeriodInput = {
  year_jalali: number;
  month_jalali: number;
  start_date: string;
  end_date: string;
  notes?: string;
};

export type UpdatePeriodInput = {
  start_date: string;
  end_date: string;
  notes?: string;
};

// ── Slips ────────────────────────────────────────────────────────

export type PayrollSlipStatus = 'draft' | 'finalized' | 'paid' | 'cancelled';
export type PayrollPaymentMethod = 'bank_transfer' | 'cash' | 'cheque';

export type OtherDeduction = {
  title: string;
  amount: string;
};

export type PayrollSlip = {
  id: string;
  period_id: string;
  period_no: string;
  period_year_jalali: number;
  period_month_jalali: number;
  employee_id: string;
  employee_name: string;
  employee_personnel_code: string;
  employee_bank_sheba: string;
  contract_id: string;
  contract_no: string;
  slip_no: string;
  working_days: string;
  vacation_days: string;
  sick_days: string;
  unpaid_leave_days: string;
  overtime_hours: string;
  base_salary_actual: string;
  housing_allowance: string;
  food_allowance: string;
  child_allowance: string;
  transportation_allowance: string;
  overtime_amount: string;
  bonus: string;
  total_earnings: string;
  insurance_employee_share: string;
  insurance_employer_share: string;
  unemployment_insurance: string;
  tax: string;
  loan_deduction: string;
  advance_deduction: string;
  other_deductions: OtherDeduction[];
  total_deductions: string;
  net_payable: string;
  status: PayrollSlipStatus;
  payment_method: PayrollPaymentMethod | null;
  payment_date: string | null;
  payment_ref: string;
  paid_at: string | null;
  notes: string;
  created_at: string;
};

export type CreateSlipInput = {
  period_id: string;
  employee_id: string;
  contract_id?: string;
  working_days: string;
  vacation_days: string;
  sick_days: string;
  unpaid_leave_days: string;
  overtime_hours: string;
  bonus: string;
  loan_deduction: string;
  advance_deduction: string;
  other_deductions: OtherDeduction[];
  notes?: string;
};

export type UpdateSlipInput = Omit<CreateSlipInput, 'period_id' | 'employee_id' | 'contract_id'>;

export type PaySlipInput = {
  payment_method: PayrollPaymentMethod;
  payment_date: string;
  payment_ref?: string;
};

export type BatchCalculateResult = {
  period_id: string;
  created: number;
  skipped: number;
  errors: string[];
};

// ── Loans ────────────────────────────────────────────────────────

export type LoanType = 'salary_advance' | 'personal' | 'emergency' | 'other';
export type LoanStatus = 'active' | 'paid_off' | 'cancelled';

export type Loan = {
  id: string;
  employee_id: string;
  employee_name: string;
  employee_personnel_code: string;
  loan_no: string;
  loan_type: LoanType;
  principal_amount: string;
  installment_amount: string;
  installment_count: number;
  paid_installments: number;
  remaining_installments: number;
  remaining_amount: string;
  start_date: string;
  status: LoanStatus;
  notes: string;
  created_at: string;
};

export type CreateLoanInput = {
  employee_id: string;
  loan_no?: string;
  loan_type: LoanType;
  principal_amount: string;
  installment_amount: string;
  installment_count: number;
  start_date: string;
  notes?: string;
};

export type UpdateLoanInput = {
  loan_type: LoanType;
  installment_amount: string;
  installment_count: number;
  start_date: string;
  notes?: string;
};

// ── Reports ──────────────────────────────────────────────────────

export type PeriodSummaryRow = {
  slip_id: string;
  slip_no: string;
  employee_id: string;
  employee_name: string;
  personnel_code: string;
  national_id: string;
  insurance_no: string;
  bank_sheba: string;
  working_days: string;
  base_salary: string;
  total_earnings: string;
  insurance_employee_share: string;
  insurance_employer_share: string;
  unemployment_insurance: string;
  tax: string;
  total_deductions: string;
  net_payable: string;
  status: PayrollSlipStatus;
};

export type AnnualSummaryRow = {
  month: number;
  month_name: string;
  slip_count: number;
  total_earnings: string;
  total_insurance_employee: string;
  total_insurance_employer: string;
  total_unemployment: string;
  total_tax: string;
  total_net_payable: string;
  period_id: string | null;
  period_status: PayrollPeriodStatus | '';
};

export type InsuranceReportRow = {
  employee_id: string;
  employee_name: string;
  personnel_code: string;
  national_id: string;
  insurance_no: string;
  working_days: string;
  total_earnings: string;
  insurance_base: string;
  employee_share: string;
  employer_share: string;
  unemployment_insurance: string;
  total_due: string;
};

export type TaxReportRow = {
  employee_id: string;
  employee_name: string;
  personnel_code: string;
  national_id: string;
  working_days: string;
  total_earnings: string;
  taxable_income: string;
  tax: string;
};

export type BankPaymentRow = {
  employee_id: string;
  employee_name: string;
  personnel_code: string;
  national_id: string;
  bank_sheba: string;
  bank_account_no: string;
  net_payable: string;
};

export type BankFormat = 'generic' | 'mellat' | 'tejarat';
