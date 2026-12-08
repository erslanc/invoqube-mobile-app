import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { InvoiceCard } from '@/components/InvoiceCard';
import { Card, ErrorText, Screen, colors } from '@/components/ui';
import { formatDate, statusColors, toISODate } from '@/lib/format';
import type { Invoice } from '@/lib/types';
import { useApi } from '@/lib/useApi';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Month calendar of invoice due dates. The web schedule page shows hard-coded
// sample appointments (there is no appointments API), so this shows real data.
export default function ScheduleScreen() {
  const { data: invoices, error, refreshing, refresh } = useApi<Invoice[]>('/api/invoices/');
  const today = toISODate(new Date());
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selected, setSelected] = useState(today);

  const byDay = new Map<string, Invoice[]>();
  for (const invoice of invoices ?? []) {
    byDay.set(invoice.due_date, [...(byDay.get(invoice.due_date) ?? []), invoice]);
  }

  const year = month.getFullYear();
  const daysInMonth = new Date(year, month.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array<null>(month.getDay()).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => toISODate(new Date(year, month.getMonth(), i + 1))),
  ];
  while (cells.length % 7) cells.push(null);

  const shiftMonth = (delta: number) => setMonth(new Date(year, month.getMonth() + delta, 1));
  const dueOnSelected = byDay.get(selected) ?? [];

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      {error && <ErrorText>{error}</ErrorText>}

      <Card>
        <View style={styles.monthRow}>
          <Pressable onPress={() => shiftMonth(-1)} hitSlop={12} accessibilityLabel="Previous month">
            <Text style={styles.arrow}>‹</Text>
          </Pressable>
          <Text style={styles.monthTitle}>
            {month.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </Text>
          <Pressable onPress={() => shiftMonth(1)} hitSlop={12} accessibilityLabel="Next month">
            <Text style={styles.arrow}>›</Text>
          </Pressable>
        </View>

        <View style={styles.grid}>
          {WEEKDAYS.map((day) => (
            <Text key={day} style={[styles.cell, styles.weekday]}>
              {day}
            </Text>
          ))}
          {cells.map((day, index) => {
            if (!day) return <View key={`empty-${index}`} style={styles.cell} />;
            const due = byDay.get(day) ?? [];
            const isSelected = day === selected;
            return (
              <Pressable
                key={day}
                style={[styles.cell, styles.day, day === today && styles.today, isSelected && styles.selected]}
                onPress={() => setSelected(day)}
                accessibilityRole="button"
                accessibilityLabel={`${formatDate(day)}, ${due.length} invoices due`}
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={[styles.dayText, isSelected && styles.selectedText]}>{Number(day.slice(8))}</Text>
                <View style={styles.dots}>
                  {due.slice(0, 3).map((invoice) => (
                    <View key={invoice.id} style={[styles.dot, { backgroundColor: statusColors[invoice.status] }]} />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <Text style={styles.heading}>Due {formatDate(selected)}</Text>
      {dueOnSelected.length === 0 ? (
        <Text style={styles.muted}>No invoices due on this day.</Text>
      ) : (
        dueOnSelected.map((invoice) => <InvoiceCard key={invoice.id} invoice={invoice} />)
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  monthRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  monthTitle: { fontSize: 18, fontWeight: '700' },
  arrow: { fontSize: 28, paddingHorizontal: 8, color: colors.accent },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, alignItems: 'center', paddingVertical: 4 },
  weekday: { fontSize: 12, color: colors.muted, fontWeight: '600' },
  day: { borderRadius: 8, minHeight: 44, justifyContent: 'center' },
  today: { backgroundColor: '#dbeafe' },
  selected: { backgroundColor: colors.primary },
  dayText: { fontSize: 15, color: colors.text },
  selectedText: { color: '#fff', fontWeight: '700' },
  dots: { flexDirection: 'row', gap: 2, height: 6, marginTop: 2 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  heading: { fontSize: 18, fontWeight: '700' },
  muted: { color: colors.muted },
});
