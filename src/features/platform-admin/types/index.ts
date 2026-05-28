export type AdminUser = {
  id: string;
  username: string;
  full_name: string;
};

export type DashboardStats = {
  total_users: number;
  verified_users: number;
  total_tenants: number;
  active_subscriptions: number;
  total_revenue: number;
  new_contact_messages: number;
  users_this_month: number;
  revenue_this_month: number;
};

export type AdminUserListItem = {
  id: string;
  full_name: string;
  phone: string;
  email: string;
  is_verified: boolean;
  is_active: boolean;
  tenant_count: number;
  last_login_at: string | null;
  created_at: string;
};

export type AdminSubscriptionItem = {
  id: string;
  tenant_id: string;
  tenant_name: string;
  plan_name: string;
  status: string;
  amount: number;
  starts_at: string | null;
  expires_at: string | null;
  created_at: string;
};

export type ContactStatus = 'new' | 'read' | 'replied' | 'archived';

export type ContactMessage = {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: ContactStatus;
  admin_note: string;
  created_at: string;
};

export type ListResult<T> = { data: T[]; total: number };

export type AdminModule = {
  code: string;
  name: string;
  description: string;
  sort_order: number;
  is_active: boolean;
};

export type PlanItem = {
  id: string;
  code: string;
  name: string;
  description: string;
  duration_days: number;
  price_irr: number;
  discount_percent: number;
  final_price: number;
  is_active: boolean;
  modules: string[];
  max_users: number;
  limits: Record<string, unknown>;
  display_order: number;
  created_at: string;
};

export type PlanInput = {
  code?: string;
  name: string;
  description: string;
  duration_days: number;
  price_irr: number;
  discount_percent: number;
  is_active: boolean;
  modules: string[];
  max_users: number;
  display_order: number;
};
