import { Link, Tabs, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';

import { InvoiceCard } from '@/components/InvoiceCard';
import { colors } from '@/components/ui';
import type { Invoice, InvoiceStatus } from '@/lib/types';
import { useApi } from '@/lib/useApi';

const FILTERS: (InvoiceStatus | 'all')[] = ['all', 'draft', 'sent', 'paid', 'overdue'];

export default function InvoiceListScreen() {
  // The dashboard opens this tab with ?status=sent or ?status=overdue.
  const params = useLocalSearchParams<{ status?: string }>();
  const { data: invoices, error, refreshing, refresh } = useApi<Invoice[]>('/api/invoices/');
  const [filter, setFilter] = useState<InvoiceStatus | 'all'>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const status = params.status as InvoiceStatus | undefined;
    if (status && FILTERS.includes(status)) setFilter(status);
  }, [params.status]);

  const all = invoices ?? [];
  const q = query.trim().toLowerCase();
  const shown = all.filter(
    (i) =>
      (filter === 'all' || i.status === filter) &&
      (!q ||
        i.invoice_number.toLowerCase().includes(q) ||
        i.client_name.toLowerCase().includes(q) ||
        i.client_email.toLowerCase().includes(q)),
  );

  return (
    <>
      <Tabs.Screen
        options={{
          headerRight: () => (
            <Link href="/invoices/new" asChild>
              <Pressable hitSlop={8} style={styles.headerButton} accessibilityRole="button">
                <Text style={styles.headerButtonText}>+ New</Text>
              </Pressable>
            </Link>
          ),
        }}
      />
      <FlatList
        data={shown}
        keyExtractor={(invoice) => String(invoice.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View style={styles.header}>
            <TextInput
              style={styles.search}
              placeholder="Search number, client or email"
              placeholderTextColor="#9ca3af"
              value={query}
              onChangeText={setQuery}
              autoCapitalize="none"
              autoCorrect={false}
              clearButtonMode="while-editing"
              accessibilityLabel="Search invoices"
            />
            <View style={styles.filters}>
              {FILTERS.map((f) => (
                <Pressable
                  key={f}
                  style={[styles.filter, filter === f && styles.filterActive]}
                  onPress={() => setFilter(f)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: filter === f }}
                >
                  <Text style={[styles.filterText, filter === f && styles.filterTextActive]}>{f}</Text>
                </Pressable>
              ))}
            </View>
            {error ? (
              <Text style={styles.error}>{error}</Text>
            ) : (
              invoices && (
                <Text style={styles.muted}>
                  Showing {shown.length} of {all.length} invoices
                </Text>
              )
            )}
          </View>
        }
        ListEmptyComponent={
          invoices && !error ? <Text style={styles.empty}>No invoices match.</Text> : undefined
        }
        renderItem={({ item }) => <InvoiceCard invoice={item} />}
      />
    </>
  );
}

const styles = StyleSheet.create({
  list: { padding: 16, gap: 12 },
  header: { gap: 12 },
  search: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filter: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { textTransform: 'capitalize', color: colors.text },
  filterTextActive: { color: '#fff', fontWeight: '600' },
  muted: { color: colors.muted },
  error: { color: colors.danger },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 32 },
  headerButton: { paddingHorizontal: 16 },
  headerButtonText: { color: colors.accent, fontSize: 16, fontWeight: '600' },
});
