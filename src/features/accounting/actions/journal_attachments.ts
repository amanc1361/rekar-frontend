'use server';

import { getErrorMessage } from '@/lib/api';
import { apiAuthed } from '@/lib/auth/session';
import type { ActionResult } from '@/features/auth/types';

export type JournalAttachment = {
  id: string;
  file_name: string;
  content_type: string;
  size_bytes: number;
  created_at: string;
};

export type JournalAttachmentList = {
  items: JournalAttachment[];
  total_bytes: number;
  max_bytes: number;
  /** سند پیش‌نویس یا موقت است — پیوست قابل افزودن/حذف */
  editable: boolean;
};

export async function listJournalAttachmentsAction(
  tenantId: string,
  entryId: string,
): Promise<ActionResult<JournalAttachmentList>> {
  try {
    return { status: 'success', data: await apiAuthed<JournalAttachmentList>(`/accounting/journal/${entryId}/attachments`, { tenantId }) };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}

export async function deleteJournalAttachmentAction(
  tenantId: string,
  entryId: string,
  attachmentId: string,
): Promise<ActionResult<null>> {
  try {
    await apiAuthed(`/accounting/journal/${entryId}/attachments/${attachmentId}`, { tenantId, method: 'DELETE' });
    return { status: 'success', data: null };
  } catch (e) {
    return { status: 'error', message: getErrorMessage(e) };
  }
}
