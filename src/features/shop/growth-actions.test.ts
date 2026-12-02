import { beforeEach,expect,it,vi } from 'vitest';
const api=vi.fn();
vi.mock('@/lib/auth/session',()=>({apiAuthed:(...args:unknown[])=>api(...args)}));
vi.mock('@/lib/api',()=>({getErrorMessage:(error:Error)=>error.message}));
import {growthAdminAction,shipmentAction,requestRefundAction} from './growth-actions';
beforeEach(()=>{api.mockReset();api.mockResolvedValue({saved:true})});
it('keeps tenant identity and structured coupon bodies in the authenticated API call',async()=>{
 const body={code:'SALE10',kind:'percent',value:'10'};
 const result=await growthAdminAction('tenant-1','coupons',{method:'POST',body});
 expect(result.status).toBe('success');expect(api).toHaveBeenCalledWith('/shop/growth/coupons',{tenantId:'tenant-1',method:'POST',body,query:undefined});
});
it('rejects unlisted admin operations before making an upstream call',async()=>{
 expect((await growthAdminAction('tenant-1','../../settings',{method:'PUT',body:{}})).status).toBe('error');expect(api).not.toHaveBeenCalled();
});
it('sends shipment and individual refund requests with their tenant scope',async()=>{
 await shipmentAction('tenant-1','order-1',{carrier:'post',tracking_code:'123'});
 expect(api).toHaveBeenLastCalledWith('/shop/orders/order-1/shipment',{tenantId:'tenant-1',method:'PUT',body:{carrier:'post',tracking_code:'123'}});
 await requestRefundAction('tenant-1','request-1','REF1');
 expect(api).toHaveBeenLastCalledWith('/shop/return-requests/request-1/refund',{tenantId:'tenant-1',method:'POST',body:{reference:'REF1'}});
});
