import 'server-only';
import { loadPermissions } from '@/features/rbac/server/guard';
import { listCategoriesAction, listCustodiansAction, listLocationsAction } from '../actions';

// داده‌های پایه‌ی فرم‌ها و مجوزهای کاربر (عملیات فقط با مجوز خودش)
export async function loadBase(tenantId: string) {
  const [cats, locs, custs, p] = await Promise.all([
    listCategoriesAction(tenantId), listLocationsAction(tenantId), listCustodiansAction(tenantId), loadPermissions(tenantId),
  ]);
  const has = (code: string) => p.isOwner || p.permissions.has(code);
  return {
    categories: cats.status === 'success' ? cats.data : [],
    locations: locs.status === 'success' ? locs.data : [],
    custodians: custs.status === 'success' ? custs.data : [],
    can: {
      create: has('fa:asset:create'), edit: has('fa:asset:update'), delete: has('fa:asset:delete'), acquire: has('fa:asset:acquire'),
      transfer: has('fa:transfer:create'), revalue: has('fa:revaluation:manage'), impair: has('fa:impairment:manage'),
      sell: has('fa:sale:create'), dispose: has('fa:disposal:create'), costs: has('fa:cost:read'), categories: has('fa:category:create'),
      locations: has('fa:location:manage'), depreciation: has('fa:depreciation:finalize'), counts: has('fa:count:manage'), reports: has('fa:report:read'),
    },
  };
}
