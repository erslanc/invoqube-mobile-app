import { router } from 'expo-router';

import { InvoiceForm } from '@/components/InvoiceForm';
import { api } from '@/lib/api';
import type { Invoice } from '@/lib/types';

export default function NewInvoiceScreen() {
  return (
    <InvoiceForm
      submitLabel="Create invoice"
      onSubmit={async (values) => {
        const invoice = await api<Invoice>('/api/invoices/new/', {
          method: 'POST',
          body: JSON.stringify(values),
        });
        router.replace({ pathname: '/invoices/[id]', params: { id: invoice.id } });
      }}
    />
  );
}
