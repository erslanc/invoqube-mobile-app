import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { InvoiceForm } from '@/components/InvoiceForm';
import { ErrorText, Loading, Screen } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import type { Invoice } from '@/lib/types';

export default function EditInvoiceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Invoice>(`/api/invoices/${id}`).then(setInvoice, (e) => setError(errorText(e)));
  }, [id]);

  if (!invoice) return <Screen>{error ? <ErrorText>{error}</ErrorText> : <Loading />}</Screen>;
  if (invoice.status !== 'draft') {
    return (
      <Screen>
        <ErrorText>Only draft invoices can be edited. This invoice is {invoice.status}.</ErrorText>
      </Screen>
    );
  }

  return (
    <InvoiceForm
      invoice={invoice}
      submitLabel="Save changes"
      onSubmit={async ({ issue_date, due_date, items }) => {
        // The update endpoint replaces all items and cannot change the client.
        await api(`/api/invoices/${invoice.id}`, {
          method: 'PUT',
          body: JSON.stringify({ issue_date, due_date, items }),
        });
        router.back();
      }}
    />
  );
}
