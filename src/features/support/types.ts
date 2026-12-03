export type SupportCategory =
  | 'bug'
  | 'qr_scan'
  | 'canvas'
  | 'account'
  | 'business'
  | 'other';

export type SupportTicketStatus = 'open' | 'in_progress' | 'resolved';

export const SUPPORT_CATEGORIES: SupportCategory[] = [
  'bug',
  'qr_scan',
  'canvas',
  'account',
  'business',
  'other',
];

export const SUPPORT_STATUSES: SupportTicketStatus[] = [
  'open',
  'in_progress',
  'resolved',
];

export interface SupportTicketItem {
  id: string;
  ticketCode: string;
  userId: string | null;
  name: string;
  email: string;
  category: SupportCategory;
  subject: string;
  message: string;
  pageUrl: string;
  locale: string;
  status: SupportTicketStatus;
  adminReply: string;
  attachments: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SupportTicketRow {
  id: string;
  ticket_code: string;
  user_id: string | null;
  name: string;
  email: string;
  category: SupportCategory;
  subject: string;
  message: string;
  page_url: string;
  locale: string;
  status: SupportTicketStatus;
  admin_reply: string;
  attachments?: string[] | null;
  created_at: string;
  updated_at: string;
}

export function mapSupportTicketRow(row: SupportTicketRow): SupportTicketItem {
  return {
    id: row.id,
    ticketCode: row.ticket_code,
    userId: row.user_id,
    name: row.name ?? '',
    email: row.email,
    category: row.category,
    subject: row.subject,
    message: row.message,
    pageUrl: row.page_url ?? '',
    locale: row.locale ?? 'th',
    status: row.status,
    adminReply: row.admin_reply ?? '',
    attachments: Array.isArray(row.attachments) ? row.attachments : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
