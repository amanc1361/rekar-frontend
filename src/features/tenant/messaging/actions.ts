'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';

export type MessagingSettings = {
  /** فقط ادمین ریکار تعیین می‌کند: platform = از طرف ریکار، own = provider خود شرکت */
  sms_source: 'platform' | 'own';
  sms_enabled: boolean; sms_provider: string; sms_sender: string; sms_username: string; sms_secret_set: boolean;
  email_enabled: boolean; smtp_host: string; smtp_port: number; smtp_security: string; smtp_username: string; smtp_password_set: boolean;
  email_from: string; email_from_name: string;
  /** ارسال گردش حساب به طرف حساب‌ها */
  activity_mode: 'off' | 'per_transaction' | 'daily' | 'weekly' | 'monthly';
  activity_hour: number;
  activity_weekday: number;
};
export type MessagingInput = Omit<MessagingSettings, 'sms_secret_set' | 'smtp_password_set' | 'sms_source'> & {
  sms_secret?: string; smtp_password?: string; clear_sms_secret?: boolean; clear_smtp_password?: boolean;
};

async function run<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { status: 'success', data: await fn() };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function getMessagingAction(tenantId: string) {
  return run(() => apiAuthed<MessagingSettings>('/messaging/settings', { tenantId }));
}
export async function saveMessagingAction(tenantId: string, body: MessagingInput) {
  return run(() => apiAuthed<MessagingSettings>('/messaging/settings', { tenantId, method: 'PUT', body }));
}
export async function testSmsAction(tenantId: string, mobile: string) {
  return run(() => apiAuthed<{ sent: boolean }>('/messaging/test-sms', { tenantId, method: 'POST', body: { mobile } }));
}
export async function testEmailAction(tenantId: string, to: string) {
  return run(() => apiAuthed<{ sent: boolean }>('/messaging/test-email', { tenantId, method: 'POST', body: { to } }));
}
