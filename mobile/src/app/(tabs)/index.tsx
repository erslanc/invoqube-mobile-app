import { Link, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { InvoiceCard } from '@/components/InvoiceCard';
import { ErrorText, Screen, StatCard, colors } from '@/components/ui';
import { formatMoney, statusColors } from '@/lib/format';
import type { Invoice, InvoiceStatus } from '@/lib/types';
import { useApi } from '@/lib/useApi';

const RECENT = 4;

export default function DashboardScreen() {
  const { data: invoices, error, refreshing, refresh } = useApi<Invoice[]>('/api/invoices/');
  const all = invoices ?? [];

  const withStatus = (status: InvoiceStatus) => all.filter((i) => i.status === status);
  const sum = (list: Invoice[]) => formatMoney(list.reduce((total, i) => total + Number(i.total_amount), 0));
  const showStatus = (status: InvoiceStatus) => router.navigate({ pathname: '/invoices', params: { status } });

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      {error && <ErrorText>{error}</ErrorText>}

      <View style={styles.actions}>
        <QuickAction label="Create invoice" href="/invoices/new" />
        <QuickAction label="All invoices" href="/invoices" />
        <QuickAction label="Analytics" href="/analytics" />
      </View>

      <View style={styles.stats}>
        <StatCard title="Total invoices" value={all.length} subtitle="All time" color={colors.accent} />
        <StatCard title="Paid" value={withStatus('paid').length} subtitle={sum(withStatus('paid'))} color={statusColors.paid} />
        <StatCard
          title="Pending"
          value={withStatus('sent').length}
          subtitle={sum(withStatus('sent'))}
          color="#ca8a04"
          onPress={() => showStatus('sent')}
        />
        <StatCard
          title="Overdue"
          value={withStatus('overdue').length}
          subtitle={sum(withStatus('overdue'))}
          color={statusColors.overdue}
          onPress={() => showStatus('overdue')}
        />
      </View>

      <View style={styles.heading}>
        <Text style={styles.title}>Recent invoices</Text>
        <Link href="/invoices" style={styles.link}>
          View all
        </Link>
      </View>
      {all.slice(0, RECENT).map((invoice) => (
        <InvoiceCard key={invoice.id} invoice={invoice} />
      ))}
      {invoices && all.length === 0 && <Text style={styles.empty}>No invoices yet.</Text>}
    </Screen>
  );
}

function QuickAction({ label, href }: { label: string; href: '/invoices/new' | '/invoices' | '/analytics' }) {
  return (
    <Link href={href} asChild>
      <Pressable style={styles.action} accessibilityRole="button">
        <Text style={styles.actionText}>{label}</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', gap: 8 },
  action: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  actionText: { color: '#fff', fontWeight: '600', textAlign: 'center' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  link: { color: colors.accent, fontSize: 16 },
  empty: { textAlign: 'center', color: colors.muted },
});
