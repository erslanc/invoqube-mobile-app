import { Link, Tabs } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { InvoiceCard } from '@/components/InvoiceCard';
import { Card, ErrorText, Screen, colors } from '@/components/ui';
import { formatDate, formatTime, statusColors, toISODate } from '@/lib/format';
import type { Appointment, Invoice } from '@/lib/types';
import { useApi } from '@/lib/useApi';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const APPOINTMENT_COLOR = '#7c3aed';
const MAX_DOTS = 3;

function groupByDay<T>(items: T[], day: (item: T) => string) {
  const map = new Map<string, T[]>();
  for (const item of items) map.set(day(item), [...(map.get(day(item)) ?? []), item]);
  return map;
}

// Month calendar of the user's appointments and invoice due dates.
export default function ScheduleScreen() {
  const appointments = useApi<Appointment[]>('/api/appointments/');
  const invoices = useApi<Invoice[]>('/api/invoices/');
  const today = toISODate(new Date());
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selected, setSelected] = useState(today);

  // Appointments are grouped by their local calendar day.
  const appointmentsByDay = groupByDay(appointments.data ?? [], (a) => toISODate(new Date(a.starts_at)));
  const invoicesByDay = groupByDay(invoices.data ?? [], (i) => i.due_date);

  const year = month.getFullYear();
  const daysInMonth = new Date(year, month.getMonth() + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array<null>(month.getDay()).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => toISODate(new Date(year, month.getMonth(), i + 1))),
  ];
  while (cells.length % 7) cells.push(null);

  const shiftMonth = (delta: number) => setMonth(new Date(year, month.getMonth() + delta, 1));
  const refreshing = appointments.refreshing || invoices.refreshing;
  const refresh = () => {
    appointments.refresh();
    invoices.refresh();
  };
  const dayAppointments = appointmentsByDay.get(selected) ?? [];
  const dayInvoices = invoicesByDay.get(selected) ?? [];

  return (
    <>
      <Tabs.Screen
        options={{
          headerRight: () => (
            <Link href={{ pathname: '/appointments/new', params: { date: selected } }} asChild>
              <Pressable hitSlop={8} style={styles.headerButton} accessibilityRole="button">
                <Text style={styles.headerButtonText}>+ New</Text>
              </Pressable>
            </Link>
          ),
        }}
      />
      <Screen refreshing={refreshing} onRefresh={refresh}>
        {appointments.error && <ErrorText>{appointments.error}</ErrorText>}
        {invoices.error && <ErrorText>{invoices.error}</ErrorText>}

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
              const booked = appointmentsByDay.get(day) ?? [];
              const due = invoicesByDay.get(day) ?? [];
              const dots = [
                ...booked.map(() => APPOINTMENT_COLOR),
                ...due.map((invoice) => statusColors[invoice.status]),
              ].slice(0, MAX_DOTS);
              const isSelected = day === selected;
              return (
                <Pressable
                  key={day}
                  style={[styles.cell, styles.day, day === today && styles.today, isSelected && styles.selected]}
                  onPress={() => setSelected(day)}
                  accessibilityRole="button"
                  accessibilityLabel={`${formatDate(day)}, ${booked.length} appointments, ${due.length} invoices due`}
                  accessibilityState={{ selected: isSelected }}
                >
                  <Text style={[styles.dayText, isSelected && styles.selectedText]}>{Number(day.slice(8))}</Text>
                  <View style={styles.dots}>
                    {dots.map((color, i) => (
                      <View key={i} style={[styles.dot, { backgroundColor: color }]} />
                    ))}
                  </View>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.legend}>
            <View style={[styles.dot, { backgroundColor: APPOINTMENT_COLOR }]} />
            <Text style={styles.muted}>Appointment</Text>
            <View style={[styles.dot, { backgroundColor: statusColors.sent }]} />
            <Text style={styles.muted}>Invoice due</Text>
          </View>
        </Card>

        <Text style={styles.heading}>{formatDate(selected)}</Text>

        <Text style={styles.subheading}>Appointments</Text>
        {dayAppointments.length === 0 ? (
          <Text style={styles.muted}>No appointments. Tap + New to add one.</Text>
        ) : (
          dayAppointments.map((appointment) => (
            <Link
              key={appointment.id}
              href={{ pathname: '/appointments/[id]', params: { id: appointment.id } }}
              asChild
            >
              <Pressable style={styles.appointment} accessibilityRole="button">
                <Text style={styles.time}>{formatTime(appointment.starts_at)}</Text>
                <View style={styles.appointmentText}>
                  <Text style={styles.client}>{appointment.client_name}</Text>
                  {!!appointment.description && <Text>{appointment.description}</Text>}
                  {!!appointment.client_address && <Text style={styles.muted}>{appointment.client_address}</Text>}
                </View>
              </Pressable>
            </Link>
          ))
        )}

        {dayInvoices.length > 0 && (
          <>
            <Text style={styles.subheading}>Invoices due</Text>
            {dayInvoices.map((invoice) => (
              <InvoiceCard key={invoice.id} invoice={invoice} />
            ))}
          </>
        )}
      </Screen>
    </>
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
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center' },
  heading: { fontSize: 18, fontWeight: '700' },
  subheading: { fontSize: 15, fontWeight: '600', color: colors.muted },
  appointment: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
    borderLeftColor: APPOINTMENT_COLOR,
  },
  time: { fontWeight: '700', fontSize: 16, color: APPOINTMENT_COLOR, minWidth: 56 },
  appointmentText: { flex: 1, gap: 2 },
  client: { fontWeight: '600', fontSize: 16 },
  muted: { color: colors.muted },
  headerButton: { paddingHorizontal: 16 },
  headerButtonText: { color: colors.accent, fontSize: 16, fontWeight: '600' },
});
