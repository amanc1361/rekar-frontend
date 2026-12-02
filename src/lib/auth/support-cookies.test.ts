import { beforeEach, expect, it, vi } from 'vitest';
const jar=vi.hoisted(()=>new Map<string,string>());
vi.mock('next/headers',()=>({cookies:async()=>({get:(k:string)=>jar.has(k)?{value:jar.get(k)}:undefined,has:(k:string)=>jar.has(k)})}));
import {getAccessToken,getRefreshToken} from './cookies';
beforeEach(()=>{jar.clear();jar.set('rekar_access','customer');jar.set('rekar_refresh','customer-refresh');});
it('selects support without touching the original session or refreshing as the customer',async()=>{
 jar.set('rekar_support','support-token');expect(await getAccessToken()).toBe('support-token');expect(await getRefreshToken()).toBeNull();
 expect(jar.get('rekar_access')).toBe('customer');expect(jar.get('rekar_refresh')).toBe('customer-refresh');
 jar.delete('rekar_support');expect(await getAccessToken()).toBe('customer');expect(await getRefreshToken()).toBe('customer-refresh');
});
