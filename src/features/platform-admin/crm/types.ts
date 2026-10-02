export type CrmUser = {
  id: string; full_name: string; phone: string; email: string; is_active: boolean; is_verified: boolean;
  created_at: string; last_login_at: string | null; days_since_login: number | null;
  owned_companies: number; member_companies: number; companies: string[];
  subscription_status: 'none' | 'trial' | 'active' | 'expired' | 'lifetime';
  next_expiry_at: string | null; subscription_ends_at: string | null; days_left: number | null; has_paid: boolean;
};

export type CrmFilter = {
  q?: string; login?: string; subscription?: string; has_company?: string; verified?: string; active?: string;
  created_from?: string; created_to?: string; sort?: string; dir?: 'asc' | 'desc'; page?: number;
};

export type TenantSMS = { sms_source: 'platform' | 'own'; sent_30d: number; failed_30d: number };

export const SUB_LABEL: Record<CrmUser['subscription_status'], string> = {
  none: 'بدون اشتراک', trial: 'آزمایشی', active: 'فعال', expired: 'منقضی', lifetime: 'دائمی',
};
