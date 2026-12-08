export type UserType = {
  id: string;
  name: string;
  email?: string;
  avatar_url: string;
  description: string;
  business_name?: string;
  vat_number?: string;
  registration_number?: string;
  address?: string;
  city?: string;
  postal_code?: string;
  country?: string;
  phone?: string;
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue';

export type LineItem = {
  id: string;
  description: string;
  quantity: number;
  unit_price: number;
  total: number;
}

export type Invoice = {
  id: string;
  invoice_number: string;
  client_name: string;
  client_email: string;
  client_address?: string;
  total_amount: number;
  status: InvoiceStatus;
  issue_date: string;
  due_date: string;
  items: LineItem[];
  tax: number;
  subtotal: number;
}

export type InvoiceStats = {
  total: number;
  pending: number;
  paid: number;
  overdue: number;
  totalRevenue: number;
  pendingRevenue: number;
}
export type StatusCounts = {
  draft: number;
  sent: number;
  paid: number;
  overdue: number;
  total: number;
};

export type TopClient = {
  client_name: string;
  revenue: number;
};

export type AnalyticsResponse = {
  total_revenue: number;
  paid_revenue: number;
  overdue_revenue: number;
  pending_revenue: number;

  status_counts: StatusCounts;

  revenue_by_month: {
    month: string;
    revenue: number;
  }[];

  top_clients: TopClient[];
};

