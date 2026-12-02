 'use server';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAdminToken } from '../actions';
import { adminFetch } from '../api';
export async function startSupportAction(userId: string, reason: string) {
 const token=await getAdminToken(); if(!token) return {error:'ابتدا وارد حساب ادمین شوید'};
 const c=await cookies(); if(c.has('rekar_support')) return {error:'ابتدا نشست پشتیبانی فعلی را پایان دهید'};
 try {
 const data=await adminFetch<{token:string;session:{id:string}}>(`/platform-admin/users/${encodeURIComponent(userId)}/support-session`,token,{method:'POST',body:{reason}});
 const opts={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/',maxAge:43200};
 c.set('rekar_support',data.token,opts);c.set('rekar_support_id',data.session.id,opts);
 } catch(e) {return {error:e instanceof Error?e.message:'ورود پشتیبانی ناموفق بود'};}
 redirect('/dashboard');
}
export async function stopSupportAction() {
 const c=await cookies();const id=c.get('rekar_support_id')?.value;const token=await getAdminToken();
 // Keep the cookie on failure so a failed revocation cannot silently resume another account.
 if(id && token) await adminFetch(`/platform-admin/support-sessions/${encodeURIComponent(id)}`,token,{method:'DELETE'});
 c.delete('rekar_support');c.delete('rekar_support_id');
 redirect('/platform-admin/users');
}
