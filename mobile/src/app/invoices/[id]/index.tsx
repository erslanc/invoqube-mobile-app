import { File, Paths } from 'expo-file-system';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import { Button, Card, ErrorText, Loading, Screen, colors } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import { formatDate, formatMoney, statusColors } from '@/lib/format';
import type { Invoice } from '@/lib/types';
import { useApi } from '@/lib/useApi';

export default function InvoiceDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: invoice, error, refreshing, reload, refresh } = useApi<Invoice>(`/api/invoices/${id}`);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true);
    try {
      await action();
    } catch (e) {
      Alert.alert(failure, errorText(e));
    } finally {
      setBusy(false);
    }
  }

  // The backend hands out a single-use download link that expires after 60 s,
  // so fetch the link and download right away, then open the share sheet.
  const sharePdf = (invoice: Invoice) =>
    run(async () => {
      const { url } = await api<{ url: string }>(`/api/invoices/${invoice.id}/pdf-link`);
      const target = new File(Paths.cache, `${invoice.invoice_number}.pdf`);
      if (target.exists) target.delete();
      const pdf = await File.downloadFileAsync(url, target);
      await Sharing.shareAsync(pdf.uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
    }, 'Could not share PDF');

  const markPaid = (invoice: Invoice) =>
    run(async () => {
      await api(`/api/invoices/${invoice.id}/mark-paid`, { method: 'POST' });
      await reload();
    }, 'Could not mark as paid');

  const remove = (invoice: Invoice) =>
    Alert.alert('Delete invoice?', `${invoice.invoice_number} will be deleted. This cannot be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          run(async () => {
            await api(`/api/invoices/${invoice.id}`, { method: 'DELETE' });
            router.back();
          }, 'Could not delete invoice'),
      },
    ]);

  if (!invoice) {
    return <Screen refreshing={refreshing} onRefresh={refresh}>{error ? <ErrorText>{error}</ErrorText> : <Loading />}</Screen>;
  }

  const isDraft = invoice.status === 'draft';
  const canMarkPaid = invoice.status !== 'paid' && invoice.status !== 'cancelled';
  const timeline = [
    { title: 'Invoice created', detail: formatDate(invoice.issue_date), done: true },
    { title: 'Invoice sent', detail: `Sent to ${invoice.client_email}`, done: !isDraft },
    invoice.status === 'overdue'
      ? { title: 'Payment overdue', detail: `Due ${formatDate(invoice.due_date)}`, done: true, late: true }
      : { title: 'Payment received', detail: 'Paid in full', done: invoice.status === 'paid' },
  ];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ title: invoice.invoice_number }} />

      <Card>
        <Text style={[styles.status, { color: statusColors[invoice.status] }]}>{invoice.status}</Text>
        <Text style={styles.total}>{formatMoney(invoice.total_amount)}</Text>
        <Text style={styles.muted}>
          Issued {formatDate(invoice.issue_date)} · Due {formatDate(invoice.due_date)}
        </Text>
      </Card>

      <Card title="Client">
        <Text>{invoice.client_name}</Text>
        <Text style={styles.muted}>{invoice.client_email}</Text>
        <Text style={styles.muted}>{invoice.client_address}</Text>
      </Card>

      <Card title="Items">
        {invoice.items.map((item) => (
          <View key={item.id} style={styles.item}>
            <View style={styles.itemText}>
              <Text>{item.description}</Text>
              <Text style={styles.muted}>
                {item.quantity} × {formatMoney(item.unit_price)}
              </Text>
            </View>
            <Text style={styles.strong}>{formatMoney(item.total)}</Text>
          </View>
        ))}
      </Card>

      <Card title="Timeline">
        {timeline.map((step) => (
          <View key={step.title} style={styles.step}>
            <View
              style={[
                styles.stepDot,
                step.done && styles.stepDone,
                'late' in step && step.late && styles.stepLate,
              ]}
            />
            <View>
              <Text style={step.done ? styles.strong : styles.muted}>{step.title}</Text>
              {step.done && <Text style={styles.muted}>{step.detail}</Text>}
            </View>
          </View>
        ))}
      </Card>

      <Button title="Share PDF" onPress={() => sharePdf(invoice)} busy={busy} />
      {canMarkPaid && <Button title="Mark as paid" variant="secondary" onPress={() => markPaid(invoice)} disabled={busy} />}
      {isDraft && (
        <>
          <Button
            title="Edit invoice"
            variant="secondary"
            onPress={() => router.push({ pathname: '/invoices/[id]/edit', params: { id: invoice.id } })}
            disabled={busy}
          />
          <Button title="Delete invoice" variant="danger" onPress={() => remove(invoice)} disabled={busy} />
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  status: { fontWeight: '600', textTransform: 'capitalize' },
  total: { fontSize: 32, fontWeight: '700' },
  muted: { color: colors.muted },
  strong: { fontWeight: '600' },
  item: { flexDirection: 'row', paddingTop: 8, borderTopWidth: 1, borderTopColor: '#f3f4f6' },
  itemText: { flex: 1 },
  step: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  stepDot: { width: 12, height: 12, borderRadius: 6, marginTop: 4, backgroundColor: colors.border },
  stepDone: { backgroundColor: statusColors.paid },
  stepLate: { backgroundColor: statusColors.overdue },
});
