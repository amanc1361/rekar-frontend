import 'server-only';
import { listWarehousesAction } from '@/features/inventory/actions';
import { listTafsilisAction } from '@/features/accounting/actions/tafsili';
import { listCostCentersAction } from '@/features/accounting/actions/cost_center_project';
import { getActiveFiscalYearAction } from '@/features/accounting/actions';
import { listTransactionTypesAction } from '@/features/inventory/transactions/actions';
import type { Direction } from '@/features/inventory/transactions/types';

const PROJECT_TAFSILI_TYPE = 51;

/** داده‌ی پایه‌ی فرم رسید و حواله — موازی */
export async function loadFormData(tenantId: string, direction: Direction) {
  const [types, warehouses, projects, costCenters, fy] = await Promise.all([
    listTransactionTypesAction(tenantId, direction), listWarehousesAction(tenantId),
    listTafsilisAction(tenantId, { tafsiliType: PROJECT_TAFSILI_TYPE, activeOnly: true, limit: 500 }),
    listCostCentersAction(tenantId),
    // دوره مالی فعال = همان انتخاب سوییچر بالای صفحه (همان که فهرست اسناد حسابداری نشان می‌دهد)
    getActiveFiscalYearAction(tenantId),
  ]);
  const error = [types, warehouses].find((r) => r.status === 'error');
  return {
    error: error && error.status === 'error' ? error.message : null,
    types: types.status === 'success' ? types.data : [],
    warehouses: warehouses.status === 'success' ? warehouses.data : [],
    projects: projects.status === 'success' ? projects.data : [],
    costCenters: costCenters.status === 'success' ? costCenters.data : [],
    fiscalYear: fy.status === 'success' ? fy.data : null,
  };
}
