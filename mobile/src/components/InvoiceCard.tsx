import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatDate, formatMoney, statusColors } from '@/lib/format';
import type { Invoice } from '@/lib/types';

import { colors } from './ui';

export function InvoiceCard({ invoice }: { invoice: Invoice }) {
  return (
    <Link href={{ pathname: '/invoices/[id]', params: { id: invoice.id } }} asChild>
      <Pressable style={styles.card}>
        <View style={styles.row}>
          <Text style={styles.number}>{invoice.invoice_number}</Text>
          <Text style={[styles.status, { color: statusColors[invoice.status] }]}>{invoice.status}</Text>
        </View>
        <Text style={styles.client}>{invoice.client_name}</Text>
        <View style={styles.row}>
          <Text style={styles.muted}>Due {formatDate(invoice.due_date)}</Text>
          <Text style={styles.amount}>{formatMoney(invoice.total_amount)}</Text>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  number: { fontWeight: '600', fontSize: 16 },
  status: { fontWeight: '600', textTransform: 'capitalize' },
  client: { fontSize: 15 },
  muted: { color: colors.muted },
  amount: { fontWeight: '700', fontSize: 16 },
});
