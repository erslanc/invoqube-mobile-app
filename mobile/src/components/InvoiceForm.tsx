import { useRef, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

import { errorText } from '@/lib/api';
import { addDays, formatMoney, toISODate } from '@/lib/format';
import type { Invoice, InvoiceItemInput } from '@/lib/types';

import { DateField } from './DateField';
import { Button, Card, Field, Info, Screen, colors } from './ui';

export interface InvoiceFormValues {
  client_name: string;
  client_email: string;
  client_address: string;
  issue_date: string;
  due_date: string;
  items: InvoiceItemInput[];
}

interface ItemRow {
  key: number;
  description: string;
  quantity: string;
  unit_price: string;
}

const SUGGESTIONS = [
  'Web Development Services',
  'Graphic Design',
  'Consulting Services',
  'Software License',
  'Monthly Subscription',
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DUE_DAYS = 7;

// Create and edit form. With an existing invoice the client is shown read-only,
// because the update endpoint (InvoiceUpdate) only accepts dates and items.
export function InvoiceForm({
  invoice,
  submitLabel,
  onSubmit,
}: {
  invoice?: Invoice;
  submitLabel: string;
  onSubmit: (values: InvoiceFormValues) => Promise<void>;
}) {
  const today = toISODate(new Date());
  const [clientName, setClientName] = useState(invoice?.client_name ?? '');
  const [clientEmail, setClientEmail] = useState(invoice?.client_email ?? '');
  const [clientAddress, setClientAddress] = useState(invoice?.client_address ?? '');
  const [issueDate, setIssueDate] = useState(invoice?.issue_date ?? today);
  const [dueDate, setDueDate] = useState(invoice?.due_date ?? addDays(today, DUE_DAYS));
  const nextKey = useRef(1);
  const newRow = (description = '', quantity = '1', unit_price = ''): ItemRow => ({
    key: nextKey.current++,
    description,
    quantity,
    unit_price,
  });
  const [items, setItems] = useState<ItemRow[]>(() =>
    invoice?.items.length
      ? invoice.items.map((i) => newRow(i.description, String(i.quantity), String(Number(i.unit_price))))
      : [newRow()],
  );
  const [busy, setBusy] = useState(false);

  const lineTotal = (row: ItemRow) => (parseInt(row.quantity, 10) || 0) * (parseFloat(row.unit_price) || 0);
  const total = items.reduce((sum, row) => sum + lineTotal(row), 0);

  function updateItem(key: number, change: Partial<ItemRow>) {
    setItems((rows) => rows.map((row) => (row.key === key ? { ...row, ...change } : row)));
  }

  function changeIssueDate(iso: string) {
    setIssueDate(iso);
    setDueDate(addDays(iso, DUE_DAYS));
  }

  async function submit() {
    const problem = validate();
    if (problem) {
      Alert.alert('Check the invoice', problem);
      return;
    }
    setBusy(true);
    try {
      await onSubmit({
        client_name: clientName.trim(),
        client_email: clientEmail.trim(),
        client_address: clientAddress.trim(),
        issue_date: issueDate,
        due_date: dueDate,
        items: validItems().map((row) => ({
          description: row.description.trim(),
          quantity: parseInt(row.quantity, 10),
          unit_price: parseFloat(row.unit_price),
        })),
      });
    } catch (e) {
      Alert.alert('Could not save invoice', errorText(e));
    } finally {
      setBusy(false);
    }
  }

  function validItems() {
    return items.filter(
      (row) => row.description.trim() && parseInt(row.quantity, 10) > 0 && parseFloat(row.unit_price) > 0,
    );
  }

  function validate() {
    if (!clientName.trim()) return 'Enter the client name.';
    if (!EMAIL.test(clientEmail.trim())) return 'Enter a valid client email.';
    if (!clientAddress.trim()) return 'Enter the client address.';
    if (dueDate < issueDate) return 'The due date cannot be before the issue date.';
    if (validItems().length === 0) return 'Add at least one item with a description, quantity and price.';
    return null;
  }

  return (
    <Screen>
      <Card title="Client">
        {invoice ? (
          <>
            <Info label="Name" value={clientName} />
            <Info label="Email" value={clientEmail} />
            <Info label="Address" value={clientAddress} />
          </>
        ) : (
          <>
            <Field label="Client name" value={clientName} onChangeText={setClientName} placeholder="Enter client name" />
            <Field
              label="Client email"
              value={clientEmail}
              onChangeText={setClientEmail}
              placeholder="client@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
            />
            <Field label="Client address" value={clientAddress} onChangeText={setClientAddress} multiline />
          </>
        )}
      </Card>

      <Card title="Dates">
        <DateField label="Issue date" value={issueDate} onChange={changeIssueDate} />
        <DateField label="Due date" value={dueDate} onChange={setDueDate} minimumDate={issueDate} />
      </Card>

      <Card title="Items">
        {items.map((row, index) => (
          <View key={row.key} style={[styles.item, index > 0 && styles.itemDivider]}>
            <Field
              label="Description"
              value={row.description}
              onChangeText={(description) => updateItem(row.key, { description })}
              placeholder="What did you deliver?"
            />
            {!row.description && (
              <View style={styles.chips}>
                {SUGGESTIONS.map((text) => (
                  <Pressable key={text} style={styles.chip} onPress={() => updateItem(row.key, { description: text })}>
                    <Text style={styles.chipText}>{text}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            <View style={styles.row}>
              <View style={styles.qty}>
                <Field
                  label="Qty"
                  value={row.quantity}
                  onChangeText={(quantity) => updateItem(row.key, { quantity: quantity.replace(/\D/g, '') })}
                  keyboardType="number-pad"
                />
              </View>
              <View style={styles.price}>
                <Field
                  label="Price (€)"
                  value={row.unit_price}
                  onChangeText={(price) => updateItem(row.key, { unit_price: price.replace(',', '.') })}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                />
              </View>
            </View>
            <View style={styles.row}>
              <Text style={styles.lineTotal}>Total {formatMoney(lineTotal(row))}</Text>
              {items.length > 1 && (
                <Pressable
                  accessibilityRole="button"
                  hitSlop={8}
                  onPress={() => setItems((rows) => rows.filter((r) => r.key !== row.key))}
                >
                  <Text style={styles.remove}>Remove</Text>
                </Pressable>
              )}
            </View>
          </View>
        ))}
        <Button title="+ Add item" variant="secondary" onPress={() => setItems((rows) => [...rows, newRow()])} />
      </Card>

      <Card>
        <View style={styles.row}>
          <Text style={styles.totalLabel}>Total</Text>
          <Text style={styles.totalValue}>{formatMoney(total)}</Text>
        </View>
      </Card>

      <Button title={submitLabel} onPress={submit} busy={busy} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  item: { gap: 8, paddingVertical: 4 },
  itemDivider: { borderTopWidth: 1, borderTopColor: '#f3f4f6', paddingTop: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 },
  qty: { flex: 1 },
  price: { flex: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { backgroundColor: '#f3f4f6', borderRadius: 16, paddingVertical: 6, paddingHorizontal: 10 },
  chipText: { fontSize: 13, color: colors.text },
  lineTotal: { fontWeight: '600', color: colors.text },
  remove: { color: colors.danger, fontWeight: '600' },
  totalLabel: { fontSize: 18, fontWeight: '600' },
  totalValue: { fontSize: 22, fontWeight: '700' },
});
