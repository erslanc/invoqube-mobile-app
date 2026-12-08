import type { InvoiceStatus } from './types';

export function formatMoney(amount: string | number) {
  return `€${Number(amount).toFixed(2)}`;
}

export function formatDate(iso: string) {
  // Date-only strings (YYYY-MM-DD) are local dates; new Date() would read them as UTC.
  return (/^\d{4}-\d{2}-\d{2}$/.test(iso) ? fromISODate(iso) : new Date(iso)).toLocaleDateString();
}

// Local calendar date as YYYY-MM-DD, the format the API uses for issue_date and due_date.
export function toISODate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromISODate(iso: string) {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(iso: string, days: number) {
  const date = fromISODate(iso);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

export const statusColors: Record<InvoiceStatus, string> = {
  draft: '#6b7280',
  sent: '#2563eb',
  paid: '#16a34a',
  overdue: '#dc2626',
  cancelled: '#9ca3af',
};

export function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
