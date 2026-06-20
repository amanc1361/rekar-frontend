import type { AgentType, CommissionStatus, CommissionType, CommissionBase, VisitOutcome, AttributionStatus, RuleScope } from '@/types/api';

export const AGENT_TYPE_LABELS: Record<AgentType, string> = {
  sales_rep: 'فروشنده',
  visitor: 'ویزیتور',
  marketer: 'بازاریاب',
};

export const AGENT_TYPE_BADGES: Record<AgentType, 'brand' | 'info' | 'success'> = {
  sales_rep: 'brand',
  visitor: 'info',
  marketer: 'success',
};

export const COMMISSION_STATUS_LABELS: Record<CommissionStatus, string> = {
  pending: 'در انتظار وصول',
  approved: 'آماده پرداخت',
  paid: 'پرداخت شد',
  cancelled: 'لغو شد',
};

export const COMMISSION_STATUS_BADGES: Record<CommissionStatus, 'warning' | 'info' | 'success' | 'default'> = {
  pending: 'warning',
  approved: 'info',
  paid: 'success',
  cancelled: 'default',
};

export const COMMISSION_TYPE_LABELS: Record<string, string> = {
  percentage: 'درصدی',
  fixed: 'مبلغ ثابت',
  mixed: 'ترکیبی',
  '': '—',
};

export const COMMISSION_BASE_LABELS: Record<CommissionBase, string> = {
  gross: 'قبل از تخفیف',
  net: 'پس از تخفیف',
  collected: 'پس از وصول',
};

export const RULE_SCOPE_LABELS: Record<RuleScope, string> = {
  all: 'همه (پیش‌فرض)',
  category: 'دسته محصول',
  product: 'محصول',
  customer: 'مشتری',
};

export const VISIT_OUTCOME_LABELS: Record<VisitOutcome, string> = {
  order_placed: 'سفارش گرفته شد',
  no_order: 'بدون سفارش',
  not_present: 'مشتری حضور نداشت',
  rescheduled: 'به وقت دیگری موکول شد',
  cancelled: 'لغو شده',
};

export const VISIT_OUTCOME_BADGES: Record<VisitOutcome, 'success' | 'warning' | 'default' | 'danger'> = {
  order_placed: 'success',
  no_order: 'warning',
  not_present: 'default',
  rescheduled: 'default',
  cancelled: 'danger',
};

export const ATTRIBUTION_STATUS_LABELS: Record<AttributionStatus, string> = {
  active: 'فعال',
  expired: 'منقضی',
  revoked: 'لغوشده',
};

export const ATTRIBUTION_STATUS_BADGES: Record<AttributionStatus, 'success' | 'warning' | 'default'> = {
  active: 'success',
  expired: 'warning',
  revoked: 'default',
};
