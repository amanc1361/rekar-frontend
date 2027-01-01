// ── ماژول تیکتینگ و پشتیبانی ─────────────────────────────────────
// این نوع‌ها آینه‌ی DTOهای بک‌اند هستند:
// rekar-backend/internal/ticketing/delivery/dto/dto.go

export type TicketScope = 'internal' | 'platform';

export type TicketType =
  | 'support'
  | 'internal_request'
  | 'complaint'
  | 'violation_report'
  | 'user_message';

export type TicketStatus =
  | 'new'
  | 'open'
  | 'pending_requester'
  | 'answered'
  | 'resolved'
  | 'closed';

export type TicketPriority = 'low' | 'normal' | 'high' | 'urgent';

export type Ticket = {
  id: string;
  tenant_id: string;
  tenant_name?: string;
  ticket_number: number;
  scope: TicketScope;
  ticket_type: TicketType;
  subject: string;
  status: TicketStatus;
  priority: TicketPriority;

  category_id: string | null;
  category_name: string;
  department_id: string | null;
  department_name: string;

  requester_id: string;
  requester_name: string;
  assignee_id: string | null;
  assignee_name: string;
  recipient_id: string | null;
  recipient_name: string;

  related_type: string;
  related_id: string | null;
  related_label: string;

  first_response_due: string | null;
  resolution_due: string | null;
  first_response_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  last_activity_at: string;
  reopened_count: number;
  is_response_overdue: boolean;
  is_resolution_overdue: boolean;

  rating: number | null;
  rating_comment: string;
  message_count: number;
  is_private: boolean;

  created_at: string;
  updated_at: string;
};

export type TicketMessage = {
  id: string;
  ticket_id: string;
  author_id: string | null;
  author_kind: 'user' | 'platform_admin' | 'system';
  author_name: string;
  body: string;
  visibility: 'public' | 'internal';
  created_at: string;
  edited_at: string | null;
};

export type TicketEvent = {
  id: string;
  actor_name: string;
  actor_kind: string;
  event_type: string;
  from_value: string;
  to_value: string;
  note: string;
  created_at: string;
};

export type TicketParticipant = {
  user_id: string;
  user_name: string;
  role: 'requester' | 'assignee' | 'recipient' | 'watcher';
};

export type TicketAttachment = {
  id: string;
  ticket_id: string;
  /** مسیر دانلود احرازشده از ریشه‌ی دامنه شامل /api/v1؛ file_url همان مقدار است */
  download_url?: string;
  file_url: string;
  file_name: string;
  content_type: string;
  size_bytes: number;
  created_at: string;
};

export type TicketThread = {
  ticket: Ticket;
  messages: TicketMessage[] | null;
  events: TicketEvent[] | null;
  participants: TicketParticipant[] | null;
  attachments: TicketAttachment[] | null;
};

export type TicketDepartment = {
  id: string;
  code: string;
  name: string;
  description: string;
  lead_user_id: string | null;
  lead_name: string;
  member_count: number;
  sort_order: number;
  is_active: boolean;
};

export type TicketDepartmentMember = { user_id: string; user_name: string };

export type TicketCategory = {
  id: string;
  code: string;
  name: string;
  description: string;
  department_id: string | null;
  department_name: string;
  sort_order: number;
  is_active: boolean;
};

export type TicketSLAPolicy = {
  id: string;
  name: string;
  category_id: string | null;
  category_name: string;
  priority: TicketPriority | null;
  first_response_mins: number;
  resolution_mins: number;
  is_active: boolean;
};

export type TicketStats = {
  total: number;
  open: number;
  resolved: number;
  closed: number;
  unassigned: number;
  overdue_response: number;
  overdue_resolution: number;
  avg_first_response_mins: number;
  avg_resolution_mins: number;
  sla_compliance_pct: number;
  avg_rating: number;
};

export type TicketAgentStat = {
  user_id: string;
  user_name: string;
  assigned: number;
  resolved: number;
  avg_first_response_mins: number;
  avg_resolution_mins: number;
  avg_rating: number;
};

export type PaginationMeta = { page: number; per_page: number; total: number; total_pages?: number };

export type TicketListResult = { data: Ticket[]; meta: PaginationMeta };

// ── ورودی‌ها ─────────────────────────────────────────────────────

export type CreateTicketInput = {
  scope?: TicketScope;
  ticket_type?: TicketType;
  subject: string;
  body: string;
  priority?: TicketPriority;
  category_id?: string | null;
  department_id?: string | null;
  recipient_id?: string | null;
  related_type?: string;
  related_id?: string | null;
  related_label?: string;
  is_private?: boolean;
  watcher_ids?: string[];
};

export type UpdateTicketInput = {
  subject?: string;
  priority?: TicketPriority;
  category_id?: string | null;
  department_id?: string | null;
  related_type?: string;
  related_id?: string | null;
  related_label?: string;
};

export type TicketListQuery = {
  scope?: TicketScope;
  ticket_type?: TicketType;
  status?: string;          // چند مقدار با کاما
  priority?: string;
  category_id?: string;
  department_id?: string;
  assignee_id?: string;
  search?: string;
  overdue?: boolean;
  unassigned?: boolean;
  mine?: boolean;
  from?: string;
  to?: string;
  page?: number;
  per_page?: number;
};

export type DepartmentInput = {
  code: string;
  name: string;
  description?: string;
  lead_user_id?: string | null;
  sort_order?: number;
  is_active?: boolean;
};

export type CategoryInput = {
  code: string;
  name: string;
  description?: string;
  department_id?: string | null;
  sort_order?: number;
  is_active?: boolean;
};

export type SLAInput = {
  name: string;
  category_id?: string | null;
  priority?: TicketPriority | null;
  first_response_mins: number;
  resolution_mins: number;
  is_active?: boolean;
};
