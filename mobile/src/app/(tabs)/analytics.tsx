import { StyleSheet, Text, View } from 'react-native';

import { Bar, Card, ErrorText, Loading, Screen, StatCard, colors } from '@/components/ui';
import { formatMoney, statusColors } from '@/lib/format';
import type { Analytics } from '@/lib/types';
import { useApi } from '@/lib/useApi';

export default function AnalyticsScreen() {
  const { data, error, refreshing, refresh } = useApi<Analytics>('/api/analytics/');

  if (!data) {
    return (
      <Screen refreshing={refreshing} onRefresh={refresh}>
        {error ? <ErrorText>{error}</ErrorText> : <Loading />}
      </Screen>
    );
  }

  const counts = data.status_counts;
  const statuses = [
    ['Paid', counts.paid, statusColors.paid],
    ['Sent', counts.sent, statusColors.sent],
    ['Overdue', counts.overdue, statusColors.overdue],
    ['Draft', counts.draft, statusColors.draft],
  ] as const;
  const maxMonth = Math.max(1, ...data.revenue_by_month.map((m) => m.revenue));

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      {error && <ErrorText>{error}</ErrorText>}

      <View style={styles.stats}>
        <StatCard title="Total revenue" value={formatMoney(data.total_revenue)} subtitle="All invoices" color={colors.accent} />
        <StatCard
          title="Paid revenue"
          value={formatMoney(data.paid_revenue)}
          subtitle={`${counts.paid} invoices`}
          color={statusColors.paid}
        />
        <StatCard
          title="Pending revenue"
          value={formatMoney(data.pending_revenue)}
          subtitle={`${counts.sent + counts.overdue} invoices`}
          color="#ca8a04"
        />
        <StatCard
          title="Overdue revenue"
          value={formatMoney(data.overdue_revenue)}
          subtitle={`${counts.overdue} invoices`}
          color={statusColors.overdue}
        />
      </View>

      <Card title="Invoice status distribution">
        {statuses.map(([label, value, color]) => (
          <View key={label} style={styles.barRow}>
            <View style={styles.row}>
              <Text>{label}</Text>
              <Text style={styles.strong}>{value}</Text>
            </View>
            <Bar fraction={counts.total ? value / counts.total : 0} color={color} />
          </View>
        ))}
      </Card>

      <Card title="Top clients by revenue">
        {data.top_clients.length === 0 ? (
          <Text style={styles.muted}>No client data available</Text>
        ) : (
          data.top_clients.map((client, index) => (
            <View key={client.client_name} style={styles.row}>
              <Text style={styles.client}>
                {index + 1}. {client.client_name}
              </Text>
              <Text style={styles.strong}>{formatMoney(client.revenue)}</Text>
            </View>
          ))
        )}
      </Card>

      <Card title="Monthly revenue (paid)">
        {data.revenue_by_month.length === 0 ? (
          <Text style={styles.muted}>No revenue data available</Text>
        ) : (
          data.revenue_by_month.map(({ month, revenue }) => (
            <View key={month} style={styles.barRow}>
              <View style={styles.row}>
                <Text>{month}</Text>
                <Text style={styles.strong}>{formatMoney(revenue)}</Text>
              </View>
              <Bar fraction={revenue / maxMonth} color={colors.accent} />
            </View>
          ))
        )}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  barRow: { gap: 6 },
  client: { flex: 1 },
  strong: { fontWeight: '600' },
  muted: { color: colors.muted },
});
