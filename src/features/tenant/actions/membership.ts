'use server';

import { redirect } from 'next/navigation';
import { getAccessToken } from '@/lib/auth/cookies';
import { apiFetch, getErrorMessage } from '@/lib/api';

type R = { status: 'success' } | { status: 'error'; message: string };

async function call(tenantId: string, path: string, body?: object): Promise<R> {
  const accessToken = await getAccessToken();
  if (!accessToken) return { status: 'error', message: 'لطفاً مجدداً وارد شوید' };
  try {
    await apiFetch(path, { method: 'POST', accessToken, tenantId, body });
    return { status: 'success' };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

/** ارسال دوباره‌ی دعوت (حتی منقضی‌شده): پیوند و مهلت ۷ روزه‌ی تازه */
export async function resendInvitationAction(tenantId: string, invitationId: string): Promise<R> {
  return call(tenantId, `/tenants/${tenantId}/invitations/${invitationId}/resend`);
}

/** خروج کاربر جاری از شرکت؛ موفقیت ← فهرست شرکت‌ها */
export async function leaveTenantAction(tenantId: string): Promise<R> {
  const r = await call(tenantId, `/tenants/${tenantId}/leave`);
  if (r.status === 'success') redirect('/tenants');
  return r;
}

/** انتقال مالکیت به عضو دیگر (فقط مالک)؛ مالک قبلی با نقش «مدیر» می‌ماند */
export async function transferOwnershipAction(tenantId: string, memberId: string): Promise<R> {
  return call(tenantId, `/tenants/${tenantId}/transfer-ownership`, { member_id: memberId });
}
