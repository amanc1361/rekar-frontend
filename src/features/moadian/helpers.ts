import type { MoadianSubmissionStatus } from '@/types/api';

export function moadianStatusLabel(s: MoadianSubmissionStatus): string {
  const labels: Record<MoadianSubmissionStatus, string> = {
    pending: 'در انتظار',
    submitted: 'ارسال شده',
    accepted: 'تأیید شده',
    rejected: 'رد شده',
    error: 'خطا',
    cancelled: 'ابطال شده',
  };
  return labels[s] || s;
}

export function moadianStatusColor(s: MoadianSubmissionStatus): 'success' | 'warning' | 'danger' | 'info' | 'default' {
  switch (s) {
    case 'accepted': return 'success';
    case 'rejected':
    case 'error': return 'danger';
    case 'submitted': return 'info';
    case 'pending': return 'warning';
    default: return 'default';
  }
}
