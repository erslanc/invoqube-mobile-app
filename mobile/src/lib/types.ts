// Mirrors backend/billing/schemas.py. Decimals arrive as strings.

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';

export interface InvoiceItem {
  id: number;
  description: string;
  quantity: number;
  unit_price: string;
  total: string;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  client_name: string;
  client_email: string;
  client_address: string;
  issue_date: string;
  due_date: string;
  status: InvoiceStatus;
  total_amount: string;
  created_at: string;
  updated_at: string;
  items: InvoiceItem[];
}

export interface InvoiceItemInput {
  description: string;
  quantity: number;
  unit_price: number;
}

// Mirrors backend/billing/analytics/schemas.py. Amounts are numbers here.
export interface Analytics {
  total_revenue: number;
  paid_revenue: number;
  overdue_revenue: number;
  pending_revenue: number;
  status_counts: { draft: number; sent: number; paid: number; overdue: number; total: number };
  revenue_by_month: { month: string; revenue: number }[];
  top_clients: { client_name: string; revenue: number }[];
}

// Mirrors UserDetailSerializer in backend/user/serializers.py.
export interface User {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string;
  description: string | null;
  business_name: string | null;
  vat_number: string | null;
  registration_number: string | null;
  address: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
  phone: string | null;
}

// Mirrors backend/scheduling/schemas.py. starts_at is ISO 8601 with an offset.
export interface Appointment {
  id: number;
  client_name: string;
  client_address: string;
  description: string;
  starts_at: string;
  created_at: string;
  updated_at: string;
}

export interface AppointmentInput {
  client_name: string;
  client_address: string;
  description: string;
  starts_at: string;
}
